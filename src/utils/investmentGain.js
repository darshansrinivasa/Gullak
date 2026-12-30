/**
 * Portfolio gain/loss for holdings with invested vs current value (stocks).
 */
export function computeStocksGainLoss(holdings = []) {
  const invested = holdings.reduce(
    (sum, h) => sum + (Number(h.investedAmount) || 0),
    0,
  )
  const value = holdings.reduce(
    (sum, h) => sum + (Number(h.currentValue) || 0),
    0,
  )
  const gainLoss = value - invested
  const gainLossPercent = invested > 0 ? (gainLoss / invested) * 100 : 0
  return { invested, value, gainLoss, gainLossPercent, count: holdings.length }
}
