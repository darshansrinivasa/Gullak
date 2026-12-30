/**
 * Credit card helpers.
 *
 * Outstanding is stored as a negative `current_balance` (debt). Spending pushes
 * the balance more negative; payments/refunds move it back toward zero.
 */

import { isLiabilityAccountType } from '@shared/runtime/accountClassification.js'

export function isCreditCardAccount(account) {
  if (!account) return false
  return isLiabilityAccountType(account.accountType)
}

/** Amount currently owed (positive number). */
export function getOutstanding(account) {
  if (!account) return 0
  const balance = Number(account.currentBalance) || 0
  return balance < 0 ? -balance : 0
}

/** Credit limit, or null when not set. */
export function getCreditLimit(account) {
  if (!account) return null
  const limit = account.creditLimit
  return limit == null ? null : Number(limit) || 0
}

/** Remaining credit = limit - outstanding. Returns null when no limit set. */
export function getAvailableCredit(account) {
  const limit = getCreditLimit(account)
  if (limit == null) return null
  return limit - getOutstanding(account)
}

/** Utilization ratio (0..1+) or null when no limit / zero limit. */
export function getUtilization(account) {
  const limit = getCreditLimit(account)
  if (limit == null || limit <= 0) return null
  return getOutstanding(account) / limit
}

/**
 * Sum of expenses charged to a card within a given month.
 *
 * @param {Array} transactions
 * @param {string} accountId
 * @param {Date} [reference] — defaults to now; uses its calendar month/year
 */
export function getCurrentMonthSpend(
  transactions,
  accountId,
  reference = new Date(),
) {
  if (!Array.isArray(transactions) || !accountId) return 0
  const month = reference.getMonth()
  const year = reference.getFullYear()

  return transactions.reduce((total, tx) => {
    if (tx.type !== 'expense') return total
    if (tx.sourceAccountId !== accountId && tx.accountId !== accountId)
      return total
    if (!tx.date) return total
    const d = new Date(tx.date)
    if (Number.isNaN(d.getTime())) return total
    if (d.getMonth() !== month || d.getFullYear() !== year) return total
    return total + (Number(tx.amount) || 0)
  }, 0)
}
