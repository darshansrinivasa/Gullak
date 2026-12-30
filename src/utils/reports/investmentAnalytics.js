import { isInvestmentAccountType } from '../../../shared/runtime/accountClassification.js'
import { getInvestmentAccountValue } from '../investmentAccountValue.js'

/**
 * Portfolio allocation and status counts from account holdings.
 * @param {Array<Object>} accounts
 */
export function computeInvestmentAnalytics(accounts = []) {
  const investmentAccounts = accounts.filter((a) =>
    isInvestmentAccountType(a.accountType),
  )

  const activeInvestments = investmentAccounts.filter(
    (a) => (a.investmentStatus ?? 'active') !== 'closed',
  )
  const maturedInvestments = investmentAccounts.filter(
    (a) => a.investmentStatus === 'matured',
  )
  const closedInvestments = investmentAccounts.filter(
    (a) => a.investmentStatus === 'closed',
  )

  const included = activeInvestments.filter((a) => a.includeInTotal)
  const total = included.reduce(
    (sum, a) => sum + getInvestmentAccountValue(a),
    0,
  )

  let stocksTotal = 0
  let fdTotal = 0
  let rdTotal = 0

  const byType = {}
  for (const account of activeInvestments) {
    const key = account.accountType
    const v = getInvestmentAccountValue(account)
    byType[key] = (byType[key] ?? 0) + v
    if (account.accountType === 'stocks') stocksTotal += v
    if (account.accountType === 'fd') fdTotal += v
    if (account.accountType === 'rd') rdTotal += v
  }

  const allocation = Object.entries(byType)
    .map(([accountType, amount]) => ({
      accountType,
      amount,
      percent: total > 0 ? (amount / total) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount)

  return {
    total,
    stocksTotal,
    fdTotal,
    rdTotal,
    allocation,
    accountCount: investmentAccounts.length,
    activeCount: activeInvestments.length,
    maturedCount: maturedInvestments.length,
    closedCount: closedInvestments.length,
    activeInvestments,
    maturedInvestments,
    closedInvestments,
  }
}
