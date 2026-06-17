import { useEffect, useState } from 'react'
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import * as portfolioApi from '../api/portfolio'
import Spinner from '../components/Spinner'
import type { PortfolioOverview } from '../types'
import { formatAssetType, formatCurrency, signedCurrency } from '../utils'

const CHART_COLORS = [
  '#6366f1', '#10b981', '#f59e0b', '#ef4444',
  '#8b5cf6', '#06b6d4', '#ec4899',
]

interface MetricCardProps {
  label: string
  value: string
  sub?: string
  positive?: boolean | null
}

function MetricCard({ label, value, sub, positive }: MetricCardProps) {
  return (
    <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-sm">
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
      <p
        className={`text-2xl font-bold mt-1.5 ${
          positive === true
            ? 'text-emerald-600'
            : positive === false
            ? 'text-red-500'
            : 'text-slate-800'
        }`}
      >
        {value}
      </p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </div>
  )
}

export default function DashboardPage() {
  const [overview, setOverview] = useState<PortfolioOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      try {
        setOverview(await portfolioApi.getOverview())
      } catch {
        setError('Failed to load portfolio overview.')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) return <div className="flex justify-center p-12"><Spinner /></div>

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
        {error}
      </div>
    )
  }

  const ov = overview!

  const chartData = Object.entries(ov.allocationByType)
    .map(([name, value]) => ({ name: formatAssetType(name), value: Number(value) }))
    .filter((d) => d.value > 0)

  const gainPositive = ov.totalGainLoss >= 0
  const cashPositive = ov.monthlyNetCashFlow >= 0

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
        <p className="text-slate-500 text-sm mt-0.5">Portfolio overview</p>
      </div>

      {/* ── Metric cards ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <MetricCard label="Total Invested" value={formatCurrency(ov.totalInvested)} />
        <MetricCard label="Portfolio Value" value={formatCurrency(ov.totalCurrentValue)} />
        <MetricCard
          label="Total Gain / Loss"
          value={signedCurrency(ov.totalGainLoss)}
          sub={`${ov.totalGainLossPercent >= 0 ? '+' : ''}${Number(ov.totalGainLossPercent).toFixed(2)}%`}
          positive={gainPositive}
        />
        <MetricCard
          label="Monthly Net Cash Flow"
          value={signedCurrency(ov.monthlyNetCashFlow)}
          sub="Income minus expenditure"
          positive={cashPositive}
        />
      </div>

      {/* ── Asset allocation chart ─────────────────────────────────────────── */}
      {chartData.length > 0 ? (
        <div className="bg-white border border-slate-100 rounded-xl p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-800 mb-4">Asset Allocation</h2>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={100}
                label={({ name, percent }) =>
                  `${name} ${(percent * 100).toFixed(0)}%`
                }
                labelLine={false}
              >
                {chartData.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="bg-white border border-slate-100 rounded-xl p-12 text-center shadow-sm">
          <p className="text-slate-400">No investments yet — add some to see your portfolio here.</p>
        </div>
      )}
    </div>
  )
}
