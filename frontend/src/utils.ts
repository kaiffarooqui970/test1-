export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatDate(dateStr: string): string {
  // Append T00:00:00 to prevent timezone shifting on date-only strings
  const d = new Date(`${dateStr}T00:00:00`)
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function formatAssetType(type: string): string {
  const map: Record<string, string> = {
    STOCK: 'Stock',
    BOND: 'Bond',
    CRYPTO: 'Crypto',
    ETF: 'ETF',
    MUTUAL_FUND: 'Mutual Fund',
    REAL_ESTATE: 'Real Estate',
    OTHER: 'Other',
  }
  return map[type] ?? type
}

export function formatFrequency(freq: string): string {
  const map: Record<string, string> = {
    MONTHLY: 'Monthly',
    WEEKLY: 'Weekly',
    ANNUAL: 'Annual',
    ONE_TIME: 'One-time',
  }
  return map[freq] ?? freq
}

export function signedCurrency(value: number): string {
  const abs = formatCurrency(Math.abs(value))
  return value >= 0 ? `+${abs}` : `-${abs}`
}
