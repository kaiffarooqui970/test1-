import { useEffect, useState } from 'react'
import * as api from '../api/investments'
import Modal from '../components/Modal'
import Spinner from '../components/Spinner'
import type { AssetType, Investment, InvestmentRequest } from '../types'
import { formatAssetType, formatCurrency, formatDate } from '../utils'

const ASSET_TYPES: AssetType[] = [
  'STOCK', 'BOND', 'CRYPTO', 'ETF', 'MUTUAL_FUND', 'REAL_ESTATE', 'OTHER',
]

interface FormState {
  assetName: string
  assetType: AssetType
  amountInvested: string
  purchaseDate: string
  expectedReturnRate: string
  actualReturnRate: string
  notes: string
}

const EMPTY_FORM: FormState = {
  assetName: '',
  assetType: 'STOCK',
  amountInvested: '',
  purchaseDate: '',
  expectedReturnRate: '',
  actualReturnRate: '',
  notes: '',
}

function toForm(inv: Investment): FormState {
  return {
    assetName: inv.assetName,
    assetType: inv.assetType,
    amountInvested: inv.amountInvested.toString(),
    purchaseDate: inv.purchaseDate,
    expectedReturnRate: (inv.expectedReturnRate * 100).toFixed(2),
    actualReturnRate: inv.actualReturnRate
      ? (inv.actualReturnRate * 100).toFixed(2)
      : '',
    notes: inv.notes ?? '',
  }
}

function toRequest(f: FormState): InvestmentRequest {
  return {
    assetName: f.assetName,
    assetType: f.assetType,
    amountInvested: parseFloat(f.amountInvested),
    purchaseDate: f.purchaseDate,
    expectedReturnRate: parseFloat(f.expectedReturnRate) / 100,
    actualReturnRate: f.actualReturnRate ? parseFloat(f.actualReturnRate) / 100 : null,
    notes: f.notes || null,
  }
}

export default function InvestmentsPage() {
  const [investments, setInvestments] = useState<Investment[]>([])
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Investment | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => { load() }, [])

  async function load() {
    try {
      setLoading(true)
      setInvestments(await api.list())
    } catch {
      setPageError('Failed to load investments.')
    } finally {
      setLoading(false)
    }
  }

  function openCreate() {
    setEditing(null); setForm(EMPTY_FORM); setFormError(''); setShowModal(true)
  }

  function openEdit(inv: Investment) {
    setEditing(inv); setForm(toForm(inv)); setFormError(''); setShowModal(true)
  }

  function closeModal() {
    setShowModal(false); setEditing(null); setForm(EMPTY_FORM)
  }

  function set(name: string, value: string) {
    setForm((p) => ({ ...p, [name]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setFormError(''); setSaving(true)
    try {
      if (editing) {
        await api.update(editing.id, toRequest(form))
      } else {
        await api.create(toRequest(form))
      }
      closeModal(); await load()
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } }).response?.data?.message
        ?? 'Save failed.'
      setFormError(msg)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Delete this investment? This cannot be undone.')) return
    try {
      await api.remove(id); await load()
    } catch {
      setPageError('Delete failed.')
    }
  }

  if (loading) return <div className="flex justify-center p-12"><Spinner /></div>

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Investments</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {investments.length} holding{investments.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={openCreate}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          + Add Investment
        </button>
      </div>

      {pageError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
          {pageError}
        </div>
      )}

      {investments.length === 0 ? (
        <div className="bg-white border border-slate-100 rounded-xl p-12 text-center shadow-sm">
          <p className="text-slate-400 text-lg mb-1">No investments yet</p>
          <p className="text-slate-400 text-sm">Click &ldquo;Add Investment&rdquo; to get started</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-100 rounded-xl overflow-x-auto shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                {['Asset', 'Type', 'Invested', 'Current Value', 'Gain / Loss', 'Purchase Date', 'Exp. Return', ''].map(
                  (h) => (
                    <th
                      key={h}
                      className={`px-4 py-3 font-medium text-slate-500 text-xs uppercase tracking-wide ${h === '' || h === 'Invested' || h === 'Current Value' || h === 'Gain / Loss' || h === 'Exp. Return' ? 'text-right' : 'text-left'}`}
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {investments.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-800">{inv.assetName}</td>
                  <td className="px-4 py-3">
                    <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded text-xs font-medium">
                      {formatAssetType(inv.assetType)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600">
                    {formatCurrency(inv.amountInvested)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-800">
                    {formatCurrency(inv.currentValue)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className={inv.gainLossAbsolute >= 0 ? 'text-emerald-600' : 'text-red-500'}>
                      {inv.gainLossAbsolute >= 0 ? '+' : ''}
                      {formatCurrency(inv.gainLossAbsolute)}
                      <span className="text-xs ml-1 opacity-75">
                        ({inv.gainLossPercent >= 0 ? '+' : ''}
                        {Number(inv.gainLossPercent).toFixed(1)}%)
                      </span>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{formatDate(inv.purchaseDate)}</td>
                  <td className="px-4 py-3 text-right text-slate-600">
                    {(inv.expectedReturnRate * 100).toFixed(1)}%
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-3 justify-end whitespace-nowrap">
                      <button
                        onClick={() => openEdit(inv)}
                        className="text-indigo-600 hover:text-indigo-800 text-xs font-medium"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(inv.id)}
                        className="text-red-500 hover:text-red-700 text-xs font-medium"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={showModal} onClose={closeModal} title={editing ? 'Edit Investment' : 'Add Investment'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Asset Name</label>
            <input
              value={form.assetName}
              onChange={(e) => set('assetName', e.target.value)}
              required
              placeholder="e.g. Apple Inc, Bitcoin, Vanguard FTSE All-World"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
              <select
                value={form.assetType}
                onChange={(e) => set('assetType', e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {ASSET_TYPES.map((t) => (
                  <option key={t} value={t}>{formatAssetType(t)}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Amount Invested (£)</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={form.amountInvested}
                onChange={(e) => set('amountInvested', e.target.value)}
                required
                placeholder="1000.00"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Purchase Date</label>
              <input
                type="date"
                value={form.purchaseDate}
                onChange={(e) => set('purchaseDate', e.target.value)}
                required
                max={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Expected Return (%/yr)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={form.expectedReturnRate}
                onChange={(e) => set('expectedReturnRate', e.target.value)}
                required
                placeholder="7.00"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Actual Return (%/yr){' '}
                <span className="text-slate-400 font-normal text-xs">optional</span>
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={form.actualReturnRate}
                onChange={(e) => set('actualReturnRate', e.target.value)}
                placeholder="—"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Notes <span className="text-slate-400 font-normal text-xs">optional</span>
            </label>
            <textarea
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
              rows={2}
              placeholder="Any notes about this holding…"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={closeModal}
              className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
            >
              {saving ? 'Saving…' : editing ? 'Update' : 'Add Investment'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
