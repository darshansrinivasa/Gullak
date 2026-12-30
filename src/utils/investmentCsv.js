import { INVESTMENT_SECTIONS } from './investmentFilters'

function escapeCsv(value) {
  const s = String(value ?? '')
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

function rowLabel(row, sectionKey) {
  if (sectionKey === 'stocks') return row.stockName ?? ''
  return row.name ?? ''
}

function providerLabel(row, sectionKey) {
  if (sectionKey === 'stocks') return row.platform ?? ''
  if (sectionKey === 'fd' || sectionKey === 'rd') return row.bank ?? ''
  return row.provider ?? ''
}

function valueLabel(row, sectionKey) {
  if (sectionKey === 'stocks') return row.currentValue ?? ''
  if (sectionKey === 'fd') return row.principal ?? ''
  if (sectionKey === 'rd') return row.currentInvestedAmount ?? row.balance ?? ''
  return row.balance ?? ''
}

/**
 * Flatten filtered overview buckets into a CSV string.
 */
export function buildInvestmentsCsv(overview = {}) {
  const headers = [
    'Type',
    'Name',
    'Provider',
    'Value',
    'Goal',
    'In net worth',
    'Gain / loss',
  ]
  const lines = [headers.map(escapeCsv).join(',')]

  for (const key of Object.keys(INVESTMENT_SECTIONS)) {
    const label = INVESTMENT_SECTIONS[key].label
    for (const row of overview[key] ?? []) {
      lines.push(
        [
          label,
          rowLabel(row, key),
          providerLabel(row, key),
          valueLabel(row, key),
          row.goalName ?? '',
          row.includeInTotal === false ? 'No' : 'Yes',
          key === 'stocks' ? (row.gainLoss ?? '') : '',
        ]
          .map(escapeCsv)
          .join(','),
      )
    }
  }

  return lines.join('\n')
}

export function downloadCsv(filename, csv) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
