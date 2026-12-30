import dayjs from 'dayjs'
import { computeRdTotals } from '../rdCalculations.js'

/**
 * RD contribution and maturity insights from investment accounts.
 * @param {Array<Object>} accounts
 * @param {import('dayjs').Dayjs} [now]
 */
export function computeRdProgressInsights(accounts = [], now = dayjs()) {
  const rds = accounts.filter(
    (a) =>
      a.accountType === 'rd' && (a.investmentStatus ?? 'active') === 'active',
  )

  let totalContributed = 0
  let activeCount = 0
  let completionSum = 0
  let completionCount = 0

  const upcoming = []
  for (const a of rds) {
    const meta = a.investmentDetails?.metadata ?? {}
    const totals = computeRdTotals(
      {
        rdStartDate: meta.rdStartDate,
        rdMaturityDate: meta.rdMaturityDate,
        monthlyContribution: meta.monthlyContribution,
      },
      { now },
    )
    const contributed = totals.currentInvestedAmount
    totalContributed += contributed

    const isActive =
      totals.isValid &&
      totals.totalMonths > 0 &&
      totals.completedMonths < totals.totalMonths
    if (isActive) {
      activeCount += 1
      completionSum += totals.progressPercent
      completionCount += 1
    }

    if (totals.isValid && totals.maturityDate) {
      const daysRemaining = dayjs(totals.maturityDate).diff(
        now.startOf('day'),
        'day',
      )
      if (daysRemaining >= 0) {
        upcoming.push({
          id: a.id,
          name: a.accountName,
          maturityDate: totals.maturityDate,
          daysRemaining,
          contributed,
        })
      }
    }
  }

  upcoming.sort(
    (x, y) => x.daysRemaining - y.daysRemaining || x.name.localeCompare(y.name),
  )

  return {
    totalContributed,
    activeCount,
    averageCompletionPercent:
      completionCount > 0 ? completionSum / completionCount : 0,
    upcomingMaturities: upcoming.slice(0, 5),
    rdCount: rds.length,
  }
}
