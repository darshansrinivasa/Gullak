import { getRdCurrentInvestedAmount } from './rdCalculations.js'
import { resolveStockCurrentValue } from './stockCalculations.js'

/**
 * Balance used for net worth, wealth summary, reports, and goal progress.
 */
export function getInvestmentAccountValue(account) {
  if (!account) return 0

  if (account.accountType === 'rd') {
    return getRdCurrentInvestedAmount(account.investmentDetails?.metadata ?? {})
  }

  if (account.accountType === 'stocks') {
    return resolveStockCurrentValue(
      account.investmentDetails?.metadata ?? {},
      account.currentBalance,
    )
  }

  return Number(account.currentBalance) || 0
}
