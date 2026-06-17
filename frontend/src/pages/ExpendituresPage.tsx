import { useEffect, useState } from 'react'
import * as api from '../api/expenditures'
import Modal from '../components/Modal'
import Spinner from '../components/Spinner'
import type { Expenditure, ExpenditureRequest, Frequency } from '../types'
import { formatCurrency, formatDate, formatFrequency } from '../utils'

const FREQUENCIES: Frequency[] = ['MONTHLY', 'WEEKLY', 'ANNUAL', 'ONE_TIME']

interface FormState {
  category: string
  description: string
  amount: string
  date: string
  recurring: boolean
  frequency: Frequency
}

const EMPTY: FormState = {
  category: '',
  description: '',
  amount: '',
  date: new Date().toISOString().split('T')[0],
  recurring: false,
  frequency: 'MONTHLY',
}

function toForm(e: Expenditure): FormState {
  return {
    category: e.category,
    description: e.description ?? '',
    amount: e.amount.toString(),
    date: e.date,
    recurring: e.recurring,
    frequency: e.frequency ?? 'MONTHLY',
  }
}

function toRequest(f: FormState): ExpenditureRequest {
  return {
    category: f.category,
    description: f.description || null,
    amount: parseFloat(f.amount),
    date: f.date,
    recurring: f.recurring,
    frequency: f.recurring ? f.frequency : null,
  }
}

export default function ExpendituresPage() {
  const [items, setItems] = useState<Expenditure[]>([])
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Expenditure | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => { load() }, [])

  async function load() {
    try { setLoading(true); setItems(await api.list()) }
    catch { setPageError('Failed to load expenditures.') }
    finally { setLoading(false) }
  }

  function openCreate() { setEditing(null); setForm(EMPTY); setFormError(''); setShowModal(true) }
  function openEdit(e: Expenditure) { setEditing(e); setForm(toForm(e)); setFormError(''); setShowModal(true) }
  function closeModal() { setShowModal(false); setEditing(null); setForm(EMPTY) }
  function set(name: string, value: string | boolean) { setForm((p) => ({ ...p, [name]: value })) }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setFormError(''); setSaving(true)
    try {
      if (editing) { await api.update(editing.id, toRequest(form)) }
      else { await api.create(toRequest(form)) }
      closeModal(); await load()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } }).response?.data?.message ?? 'Save failed.'
      setFormError(msg)
    } finally { setSaving(false) }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Remove this expenditure?')) return
    try { await api.remove(id); await load() }
    catch { setPageError('Delete failed.') }
  }

  const totalMonthly = items.reduce((sum, e) => {
    if (!e.recurring) return sum
    const multiplier = e.frequency === 'WEEKLY' ? 52 / 12 : e.frequency === 'ANNUAL' ? 1 / 12 : 1
    return sum + e.amount * multiplier
  }, 0)

  if (loading) return <div className="flex justify-center p-12"><Spinner /></div>

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Expenditures</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Recurring monthly total: <span className="font-medium text-red-500">{formatCurrency(totalMonthly)}</span>
          </p>
        </div>
        <button
          onClick={openCreate}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          + Add Expenditure
        </button>
      </div>

      {pageError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{pageError}</div>
      )}

      {items.length === 0 ? (
        <div className="bg-white border border-slate-100 rounded-xl p-12 text-center shadow-sm">
          <p className="text-slate-400">No expenditures recorded yet.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-100 rounded-xl overflow-x-auto shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                {['Category', 'Description', 'Amount', 'Date', 'Recurring', ''].map((h) => (
                  <th key={h} className={`px-4 py-3 font-medium text-slate-500 text-xs uppercase tracking-wide ${h === 'Amount' ? 'text-right' : 'text-left'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {items.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-800">{e.category}</td>
                  <td className="px-4 py-3 text-slate-500">{e.description ?? '—'}</td>
                  <td className="px-4 py-3 text-right font-medium text-red-500">{formatCurrency(e.amount)}</td>
                  <td className="px-4 py-3 text-slate-500">{formatDate(e.date)}</td>
                  <td className="px-4 py-3">
                    {e.recurring ? (
                      <span className="bg-amber-50 text-amber-700 px-2 py-0.5 rounded text-xs font-medium">
                        {formatFrequency(e.frequency ?? 'MONTHLY')}
                      </span>
                    ) : (
                      <span className="text-slate-400 text-xs">One-off</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-3 justify-end whitespace-nowrap">
                      <button onClick={() => openEdit(e)} className="text-indigo-600 hover:text-indigo-800 text-xs font-medium">Edit</button>
                      <button onClick={() => handleDelete(e.id)} className="text-red-500 hover:text-red-700 text-xs font-medium">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={showModal} onClose={closeModal} title={editing ? 'Edit Expenditure' : 'Add Expenditure'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{formError}</div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
              <input value={form.category} onChange={(e) => set('category', e.target.value)} required placeholder="e.g. Rent, Groceries" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Amount (£)</label>
              <input type="number" min="0.01" step="0.01" value={form.amount} onChange={(e) => set('amount', e.target.value)} required placeholder="150.00" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
              <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} required className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Description <span className="text-slate-400 font-normal text-xs">optional</span></label>
              <input value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Additional detail" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              id="recurring-check"
              type="checkbox"
              checked={form.recurring}
              onChange={(e) => set('recurring', e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <label htmlFor="recurring-check" className="text-sm font-medium text-slate-700">
              Recurring expenditure
            </label>
          </div>

          {form.recurring && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Frequency</label>
              <select value={form.frequency} onChange={(e) => set('frequency', e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                {FREQUENCIES.filter((f) => f !== 'ONE_TIME').map((f) => (
                  <option key={f} value={f}>{formatFrequency(f)}</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={closeModal} className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">Cancel</button>
            <button type="submit" disabled={saving} className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors">{saving ? 'Saving…' : editing ? 'Update' : 'Add Expenditure'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
