import { getAccountTypeLabel } from '../data/accountTypes'
import { formatCurrencyShort, formatPercent } from './format'

/**
 * Rule-based insights from reports analytics bundle (no AI).
 */
export function buildFinancialInsights(analytics, currency = 'INR') {
  if (!analytics) return []

  const insights = []
  const { summary, categoryBreakdown, accountAnalytics, investmentAnalytics } =
    analytics

  if (categoryBreakdown?.length) {
    const top = categoryBreakdown[0]
    insights.push({
      id: 'top-category',
      title: 'Highest spending category',
      value: top.category,
      detail: `${formatCurrencyShort(top.amount, currency)} (${formatPercent(top.percent)})`,
      tone: 'expense',
    })
  }

  // Nothing recorded before means there is nothing to compare with.
  if (summary?.previous?.transactionCount > 0) {
    const delta = summary.savings - summary.previous.savings
    const improved = delta >= 0
    insights.push({
      id: 'savings-delta',
      title: improved
        ? 'Saved more than the period before'
        : 'Saved less than the period before',
      value: formatCurrencyShort(Math.abs(delta), currency),
      detail: `${formatCurrencyShort(summary.previous.savings, currency)} then, ${formatCurrencyShort(summary.savings, currency)} now`,
      tone: improved ? 'positive' : 'warning',
    })
  }

  if (accountAnalytics?.length) {
    const byUsage = [...accountAnalytics].sort(
      (a, b) => b.transactionCount - a.transactionCount,
    )
    const mostUsed = byUsage[0]
    if (mostUsed?.transactionCount > 0) {
      insights.push({
        id: 'most-used-account',
        title: 'Most active account',
        value: mostUsed.accountName,
        detail: `${mostUsed.transactionCount} transactions in period`,
        tone: 'neutral',
      })
    }

    const topSpender = [...accountAnalytics].sort(
      (a, b) => b.spendingTotal - a.spendingTotal,
    )[0]
    if (topSpender?.spendingTotal > 0) {
      insights.push({
        id: 'top-spending-account',
        title: 'Highest spending account',
        value: topSpender.accountName,
        detail: formatCurrencyShort(topSpender.spendingTotal, currency),
        tone: 'expense',
      })
    }
  }

  if (investmentAnalytics?.allocation?.length) {
    const topAlloc = investmentAnalytics.allocation[0]
    insights.push({
      id: 'investment-allocation',
      title: 'Largest investment allocation',
      value: formatPercent(topAlloc.percent),
      detail: `${getAccountTypeLabel(topAlloc.accountType)} · ${formatCurrencyShort(topAlloc.amount, currency)}`,
      tone: 'investment',
    })
  }

  if (summary?.income > 0) {
    insights.push({
      id: 'savings-rate',
      title: 'Period savings rate',
      value: formatPercent(summary.savingsRate),
      detail:
        summary.savings < 0
          ? `Spent ${formatCurrencyShort(-summary.savings, currency)} more than came in`
          : `${formatCurrencyShort(summary.savings, currency)} saved`,
      tone: summary.savings < 0 ? 'warning' : 'positive',
    })
  }

  return insights.slice(0, 6)
}
