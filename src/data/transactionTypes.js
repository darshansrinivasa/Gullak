/**
 * Transaction type registry — money movement only (investments are created on Investments page).
 */
export const TRANSACTION_TYPES = [
  {
    value: 'expense',
    label: 'Expense',
    implemented: true,
    affectsBalance: true,
    requiresCategory: true,
  },
  {
    value: 'income',
    label: 'Income',
    implemented: true,
    affectsBalance: true,
    requiresCategory: true,
  },
  {
    value: 'transfer',
    label: 'Transfer',
    implemented: true,
    affectsBalance: true,
    requiresCategory: false,
    countsTowardMonthlyStats: false,
  },
  {
    value: 'withdrawal',
    label: 'Withdrawal (ATM / cash)',
    implemented: true,
    affectsBalance: true,
    requiresCategory: false,
    countsTowardMonthlyStats: false,
  },
  {
    value: 'deposit',
    label: 'Deposit (cash → bank)',
    implemented: true,
    affectsBalance: true,
    requiresCategory: false,
    countsTowardMonthlyStats: false,
  },
  {
    value: 'credit_card_payment',
    label: 'Pay Credit Card',
    implemented: true,
    affectsBalance: true,
    requiresCategory: false,
    countsTowardMonthlyStats: false,
  },
]

export const IMPLEMENTED_TRANSACTION_TYPES = TRANSACTION_TYPES.filter(
  (t) => t.implemented,
)

const labelByValue = Object.fromEntries(
  TRANSACTION_TYPES.map((t) => [t.value, t.label]),
)

export function getTransactionTypeLabel(value) {
  return labelByValue[value] ?? value
}

export function countsTowardMonthlyStats(type) {
  const entry = TRANSACTION_TYPES.find((t) => t.value === type)
  if (!entry) return type === 'income' || type === 'expense'
  return (
    entry.countsTowardMonthlyStats !== false &&
    (type === 'income' || type === 'expense')
  )
}
