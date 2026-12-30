import { formatDate } from './format'
import { getShortTypeLabel } from './transactionFilters'

function escapeCsv(value) {
  const s = value == null ? '' : String(value)
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

function accountName(map, id) {
  return id ? (map[id] ?? '') : ''
}

/**
 * Build a CSV string from a (deduplicated) transaction list.
 * @param {Array<Object>} transactions
 * @param {Record<string, string>} accountNameById
 */
export function buildTransactionsCsv(transactions = [], accountNameById = {}) {
  const header = [
    'Date',
    'Type',
    'Category',
    'Note',
    'From account',
    'To account',
    'Amount',
  ]

  const rows = transactions.map((t) => {
    let from = ''
    let to = ''

    if (t.type === 'income') {
      to = accountName(accountNameById, t.destinationAccountId ?? t.accountId)
    } else if (t.type === 'expense') {
      from = accountName(accountNameById, t.sourceAccountId ?? t.accountId)
    } else {
      from = accountName(accountNameById, t.sourceAccountId)
      to =
        t.investmentName ?? accountName(accountNameById, t.destinationAccountId)
    }

    return [
      formatDate(t.date),
      getShortTypeLabel(t.type),
      t.category ?? '',
      t.note ?? '',
      from,
      to,
      (Number(t.amount) || 0).toFixed(2),
    ]
  })

  return [header, ...rows]
    .map((cols) => cols.map(escapeCsv).join(','))
    .join('\n')
}

/** Trigger a client-side CSV download. */
export function downloadCsv(filename, csv) {
  if (typeof document === 'undefined') return
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
