/**
 * Search + type filtering for the Transactions page.
 */

const SHORT_TYPE_LABELS = {
  income: 'Income',
  expense: 'Expense',
  transfer: 'Transfer',
  withdrawal: 'Withdrawal',
  deposit: 'Deposit',
  credit_card_payment: 'Credit Card Payment',
  investment: 'Investment',
}

/** Fixed display order for type-filter chips. */
export const TYPE_FILTER_ORDER = [
  'income',
  'expense',
  'transfer',
  'withdrawal',
  'deposit',
  'credit_card_payment',
  'investment',
]

export function getShortTypeLabel(type) {
  return SHORT_TYPE_LABELS[type] ?? type
}

/** Transaction types actually present in a set, in display order. */
export function getPresentTransactionTypes(transactions = []) {
  const present = new Set(transactions.map((t) => t.type))
  return TYPE_FILTER_ORDER.filter((type) => present.has(type))
}

/**
 * Whether a transaction matches a free-text query (note, category, type,
 * account names, investment name, amount).
 */
export function transactionMatchesQuery(t, query, accountNameById = {}) {
  const q = String(query ?? '')
    .trim()
    .toLowerCase()
  if (!q) return true

  const haystack = [
    t.note,
    t.category,
    getShortTypeLabel(t.type),
    t.investmentName,
    accountNameById[t.sourceAccountId],
    accountNameById[t.destinationAccountId],
    accountNameById[t.accountId],
    t.amount,
  ]

  return haystack.some(
    (part) => part != null && String(part).toLowerCase().includes(q),
  )
}

/**
 * Apply type + search filters to a transaction list.
 * @param {Array<Object>} transactions
 * @param {{ type?: string, query?: string }} filters
 * @param {Record<string, string>} accountNameById
 */
export function filterTransactions(
  transactions = [],
  { type = '', query = '' } = {},
  accountNameById = {},
) {
  return transactions.filter((t) => {
    if (type && t.type !== type) return false
    if (query && !transactionMatchesQuery(t, query, accountNameById))
      return false
    return true
  })
}
