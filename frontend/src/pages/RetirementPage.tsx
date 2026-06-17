import { useEffect, useState } from 'react'
import * as portfolioApi from '../api/portfolio'
import Spinner from '../components/Spinner'
import type { RetirementProjection, RetirementSettings } from '../types'
import { formatCurrency } from '../utils'

interface FormState {
  retirementAge: string
  monthlyContribution: string
  expectedAnnualReturn: string
  expectedInflationRate: string
}

function toForm(s: RetirementSettings): FormState {
  return {
    retirementAge: s.retirementAge.toString(),
    monthlyContribution: s.monthlyContribution.toString(),
    expectedAnnualReturn: (s.expectedAnnualReturn * 100).toFixed(1),
    expectedInflationRate: (s.expectedInflationRate * 100).toFixed(1),
  }
}

interface StatRowProps { label: string; value: string }
function StatRow({ label, value }: StatRowProps) {
  return (
    <div className="flex justify-between items-center py-2 border-b border-slate-50 last:border-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-sm font-medium text-slate-800">{value}</span>
    </div>
  )
}

export default function RetirementPage() {
  const [settings, setSettings] = useState<RetirementSettings | null>(null)
  const [projection, setProjection] = useState<RetirementProjection | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [form, setForm] = useState<FormState>({
    retirementAge: '67',
    monthlyContribution: '500',
    expectedAnnualReturn: '7.0',
    expectedInflationRate: '3.0',
  })
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  useEffect(() => { load() }, [])

  async function load() {
    try {
      setLoading(true)
      const [s, p] = await Promise.all([
        portfolioApi.getRetirementSettings(),
        portfolioApi.getRetirementProjection(),
      ])
      setSettings(s)
      setProjection(p)
      setForm(toForm(s))
    } catch (err: unknown) {
      // Projection fails if no date_of_birth in JWT — show a friendly message
      const status = (err as { response?: { status?: number } }).response?.status
      setError(
        status === 400
          ? 'Date of birth missing from your profile — please log out and back in.'
          : 'Failed to load retirement data.',
      )
    } finally {
      setLoading(false)
    }
  }

  function set(name: string, value: string) { setForm((p) => ({ ...p, [name]: value })) }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault(); setSaveError(''); setSaving(true)
    try {
      await portfolioApi.updateRetirementSettings({
        retirementAge: parseInt(form.retirementAge),
        monthlyContribution: parseFloat(form.monthlyContribution),
        expectedAnnualReturn: parseFloat(form.expectedAnnualReturn) / 100,
        expectedInflationRate: parseFloat(form.expectedInflationRate) / 100,
      })
      await load()
    } catch {
      setSaveError('Failed to save settings.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="flex justify-center p-12"><Spinner /></div>

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Retirement Projection</h1>
        <p className="text-slate-500 text-sm mt-0.5">
          Compound interest forecast to age {settings?.retirementAge ?? 67}
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 text-sm">
          {error}
        </div>
      )}

      {/* ── Projection cards ──────────────────────────────────────────────── */}
      {projection && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {/* Hero card */}
          <div className="bg-indigo-600 text-white p-6 rounded-xl md:col-span-1 flex flex-col justify-between">
            <div>
              <p className="text-indigo-200 text-xs font-medium uppercase tracking-wide">
                Real Value at Age {projection.retirementAge}
              </p>
              <p className="text-4xl font-bold mt-2">{formatCurrency(projection.realFutureValue)}</p>
              <p className="text-indigo-200 text-sm mt-1">In today&apos;s purchasing power</p>
            </div>
            <p className="text-indigo-300 text-xs mt-4">
              Inflation-adjusted @ {(projection.inflationRate * 100).toFixed(1)}% p.a.
            </p>
          </div>

          {/* Nominal card */}
          <div className="bg-white border border-slate-100 shadow-sm p-6 rounded-xl md:col-span-1">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Nominal Future Value</p>
            <p className="text-3xl font-bold text-slate-800 mt-2">{formatCurrency(projection.nominalFutureValue)}</p>
            <p className="text-slate-400 text-sm mt-1">Before inflation adjustment</p>
          </div>

          {/* Stats card */}
          <div className="bg-white border border-slate-100 shadow-sm p-5 rounded-xl md:col-span-1">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-3">Key Assumptions</p>
            <StatRow label="Current age"          value={`${projection.currentAge}`} />
            <StatRow label="Years remaining"       value={`${projection.yearsRemaining} yr`} />
            <StatRow label="Current portfolio"     value={formatCurrency(projection.currentPortfolioValue)} />
            <StatRow label="Monthly contribution"  value={formatCurrency(projection.monthlyContribution)} />
            <StatRow label="Expected return"       value={`${(projection.expectedAnnualReturn * 100).toFixed(1)}% p.a.`} />
            <StatRow label="Inflation"             value={`${(projection.inflationRate * 100).toFixed(1)}% p.a.`} />
          </div>
        </div>
      )}

      {/* ── Settings form ─────────────────────────────────────────────────── */}
      <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-6 max-w-md">
        <h2 className="text-base font-semibold text-slate-800 mb-4">Adjust Assumptions</h2>

        {saveError && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg mb-4 text-sm">{saveError}</div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Retirement Age</label>
              <input
                type="number" min="55" max="85"
                value={form.retirementAge}
                onChange={(e) => set('retirementAge', e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Monthly Contribution (£)</label>
              <input
                type="number" min="0" step="50"
                value={form.monthlyContribution}
                onChange={(e) => set('monthlyContribution', e.target.value)}
                required
                placeholder="500"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Expected Return (%/yr)</label>
              <input
                type="number" min="0" max="50" step="0.5"
                value={form.expectedAnnualReturn}
                onChange={(e) => set('expectedAnnualReturn', e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Inflation Rate (%/yr)</label>
              <input
                type="number" min="0" max="20" step="0.5"
                value={form.expectedInflationRate}
                onChange={(e) => set('expectedInflationRate', e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
          >
            {saving ? 'Saving…' : 'Recalculate'}
          </button>
        </form>
      </div>
    </div>
  )
}
