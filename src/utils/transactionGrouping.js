import {
  isAccountMovementType,
  isInvestmentTransactionType,
} from './accountMovement'

/**
 * Account IDs this transaction belongs to, for filtering by account.
 */
export function getAccountIdsForTransaction(transaction) {
  const ids = new Set()

  if (transaction.type === 'income') {
    const id = transaction.destinationAccountId ?? transaction.accountId
    if (id) ids.add(id)
    return [...ids]
  }

  if (transaction.type === 'expense') {
    const id = transaction.sourceAccountId ?? transaction.accountId
    if (id) ids.add(id)
    return [...ids]
  }

  if (isAccountMovementType(transaction.type)) {
    if (transaction.sourceAccountId) ids.add(transaction.sourceAccountId)
    if (transaction.destinationAccountId)
      ids.add(transaction.destinationAccountId)
    return [...ids]
  }

  if (isInvestmentTransactionType(transaction.type)) {
    // Funded from a liquid account; destination/investmentId are holdings, not spending accounts.
    if (transaction.sourceAccountId) ids.add(transaction.sourceAccountId)
    return [...ids]
  }

  if (transaction.accountId) ids.add(transaction.accountId)
  if (transaction.sourceAccountId) ids.add(transaction.sourceAccountId)
  if (transaction.destinationAccountId)
    ids.add(transaction.destinationAccountId)
  return [...ids]
}
