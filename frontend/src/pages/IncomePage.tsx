import { useEffect, useState } from 'react'
import * as api from '../api/income'
import Modal from '../components/Modal'
import Spinner from '../components/Spinner'
import type { Frequency, IncomeSource, IncomeSourceRequest } from '../types'
import { formatCurrency, formatDate, formatFrequency } from '../utils'

const FREQUENCIES: Frequency[] = ['MONTHLY', 'WEEKLY', 'ANNUAL', 'ONE_TIME']

interface FormState {
  sourceName: string
  amount: string
  frequency: Frequency
  startDate: string
  endDate: string
}

const EMPTY: FormState = {
  sourceName: '',
  amount: '',
  frequency: 'MONTHLY',
  startDate: '',
  endDate: '',
}

function toForm(s: IncomeSource): FormState {
  return {
    sourceName: s.sourceName,
    amount: s.amount.toString(),
    frequency: s.frequency,
    startDate: s.startDate,
    endDate: s.endDate ?? '',
  }
}

function toRequest(f: FormState): IncomeSourceRequest {
  return {
    sourceName: f.sourceName,
    amount: parseFloat(f.amount),
    frequency: f.frequency,
    startDate: f.startDate,
    endDate: f.endDate || null,
  }
}

export default function IncomePage() {
  const [sources, setSources] = useState<IncomeSource[]>([])
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<IncomeSource | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => { load() }, [])

  async function load() {
    try {
      setLoading(true); setSources(await api.list())
    } catch { setPageError('Failed to load income sources.') }
    finally { setLoading(false) }
  }

  function openCreate() { setEditing(null); setForm(EMPTY); setFormError(''); setShowModal(true) }
  function openEdit(s: IncomeSource) { setEditing(s); setForm(toForm(s)); setFormError(''); setShowModal(true) }
  function closeModal() { setShowModal(false); setEditing(null); setForm(EMPTY) }
  function set(name: string, value: string) { setForm((p) => ({ ...p, [name]: value })) }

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
    if (!window.confirm('Remove this income source?')) return
    try { await api.remove(id); await load() }
    catch { setPageError('Delete failed.') }
  }

  const totalMonthly = sources.reduce((sum, s) => sum + s.monthlyEquivalent, 0)

  if (loading) return <div className="flex justify-center p-12"><Spinner /></div>

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Income</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Total monthly: <span className="font-medium text-emerald-600">{formatCurrency(totalMonthly)}</span>
          </p>
        </div>
        <button
          onClick={openCreate}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          + Add Income
        </button>
      </div>

      {pageError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{pageError}</div>
      )}

      {sources.length === 0 ? (
        <div className="bg-white border border-slate-100 rounded-xl p-12 text-center shadow-sm">
          <p className="text-slate-400">No income sources yet.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-100 rounded-xl overflow-x-auto shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                {['Source', 'Frequency', 'Amount', 'Monthly Equivalent', 'Start Date', 'End Date', ''].map((h) => (
                  <th key={h} className={`px-4 py-3 font-medium text-slate-500 text-xs uppercase tracking-wide ${h === 'Amount' || h === 'Monthly Equivalent' ? 'text-right' : 'text-left'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {sources.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-800">{s.sourceName}</td>
                  <td className="px-4 py-3">
                    <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-xs font-medium">
                      {formatFrequency(s.frequency)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600">{formatCurrency(s.amount)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-emerald-600">{formatCurrency(s.monthlyEquivalent)}</td>
                  <td className="px-4 py-3 text-slate-500">{formatDate(s.startDate)}</td>
                  <td className="px-4 py-3 text-slate-500">{s.endDate ? formatDate(s.endDate) : '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-3 justify-end whitespace-nowrap">
                      <button onClick={() => openEdit(s)} className="text-indigo-600 hover:text-indigo-800 text-xs font-medium">Edit</button>
                      <button onClick={() => handleDelete(s.id)} className="text-red-500 hover:text-red-700 text-xs font-medium">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={showModal} onClose={closeModal} title={editing ? 'Edit Income Source' : 'Add Income Source'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{formError}</div>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Source Name</label>
            <input value={form.sourceName} onChange={(e) => set('sourceName', e.target.value)} required placeholder="e.g. Salary, Freelance" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Amount (£)</label>
              <input type="number" min="0.01" step="0.01" value={form.amount} onChange={(e) => set('amount', e.target.value)} required placeholder="3000.00" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Frequency</label>
              <select value={form.frequency} onChange={(e) => set('frequency', e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                {FREQUENCIES.map((f) => <option key={f} value={f}>{formatFrequency(f)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Start Date</label>
              <input type="date" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} required className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">End Date <span className="text-slate-400 font-normal text-xs">optional</span></label>
              <input type="date" value={form.endDate} onChange={(e) => set('endDate', e.target.value)} min={form.startDate} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={closeModal} className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">Cancel</button>
            <button type="submit" disabled={saving} className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors">{saving ? 'Saving…' : editing ? 'Update' : 'Add Source'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
