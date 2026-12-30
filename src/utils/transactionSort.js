/**
 * Sort transactions by transaction date (DESC), then created_at (DESC).
 * Uses `date` (transaction_date), not insertion order.
 */
export function compareTransactionsByDateDesc(a, b) {
  const dateCmp = String(b.date ?? '').localeCompare(String(a.date ?? ''))
  if (dateCmp !== 0) return dateCmp
  return String(b.created_at ?? '').localeCompare(String(a.created_at ?? ''))
}

export function sortTransactionsByDateDesc(transactions) {
  return [...transactions].sort(compareTransactionsByDateDesc)
}
