import { getAccountTypeLabel } from '../data/accountTypes'
import { getInvestmentFundingAccounts } from './transactionAccountSelection'

export const INVESTMENT_TRANSACTION_TYPE = 'investment'

export function isInvestmentTransactionType(type) {
  return type === INVESTMENT_TRANSACTION_TYPE
}

/** @deprecated Use getInvestmentFundingAccounts */
export function getInvestmentSourceAccounts(accounts) {
  return getInvestmentFundingAccounts(accounts)
}

export { getInvestmentFundingAccounts }

export function getInvestmentTransactionDisplayLabel(
  transaction,
  accountNameById,
) {
  const name =
    transaction.investmentName ??
    accountNameById[transaction.investmentId] ??
    accountNameById[transaction.destinationAccountId] ??
    'Investment'
  return `Investment → ${name}`
}

export function getInvestmentTypeLabel(accountType) {
  return getAccountTypeLabel(accountType)
}

/**
 * Find the 1:1 investment ledger row for a holding (client-side).
 */
export function findLinkedTransactionForInvestment(accountId, transactions) {
  if (!accountId || !transactions?.length) return null
  return (
    transactions.find(
      (t) =>
        t.type === INVESTMENT_TRANSACTION_TYPE &&
        (t.investmentId === accountId || t.destinationAccountId === accountId),
    ) ?? null
  )
}
