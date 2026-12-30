import {
  isAccountMovementType,
  isInvestmentTransactionType,
} from './accountMovement'

/**
 * Signed effect of a transaction on a specific account's balance.
 * Also decides the +/- sign in lists filtered to one account.
 *
 * @param {Object} t transaction
 * @param {string} accountId account to evaluate from
 * @returns {number} positive = increases balance, negative = decreases
 */
export function getSignedAmountForAccount(t, accountId) {
  if (!accountId) return 0
  const amount = Number(t.amount) || 0

  if (t.type === 'income') {
    const id = t.destinationAccountId ?? t.accountId
    return id === accountId ? amount : 0
  }

  if (t.type === 'expense') {
    const id = t.sourceAccountId ?? t.accountId
    return id === accountId ? -amount : 0
  }

  if (isAccountMovementType(t.type)) {
    if (t.sourceAccountId === accountId) return -amount
    if (t.destinationAccountId === accountId) return amount
    return 0
  }

  if (isInvestmentTransactionType(t.type)) {
    if (t.sourceAccountId === accountId) return -amount
    return 0
  }

  return 0
}

/**
 * Compute the account balance *after* each transaction, working from the
 * current balance backwards through a DATE-DESC sorted list. Because it uses
 * the account's full history, each value stays correct even when the list is
 * later filtered for display (period / type / search).
 *
 * @param {Object} account must include `id` and `currentBalance`
 * @param {Array<Object>} sortedDescTransactions newest first
 * @returns {Map<string, number>} transactionId -> balance after that transaction
 */
export function computeRunningBalanceById(
  account,
  sortedDescTransactions = [],
) {
  const map = new Map()
  let balanceAfter = Number(account?.currentBalance) || 0

  for (const t of sortedDescTransactions) {
    map.set(t.id, balanceAfter)
    balanceAfter -= getSignedAmountForAccount(t, account?.id)
  }

  return map
}
