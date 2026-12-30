import dayjs from 'dayjs'
import { normalizeTrendMonths } from './reportFilters.js'

/**
 * Calendar month buckets for monthly trend charts.
 * @param {string} endDateYmd - YYYY-MM-DD
 * @param {number} [trendMonths]
 */
export function buildMonthlyTrendMonthBuckets(endDateYmd, trendMonths) {
  const trendN = normalizeTrendMonths(trendMonths)
  const end = dayjs(endDateYmd).endOf('month')
  const start = end.subtract(trendN - 1, 'month').startOf('month')

  const months = []
  let cursor = start
  while (cursor.isBefore(end) || cursor.isSame(end, 'month')) {
    months.push({
      period: cursor.format('YYYY-MM'),
      label: cursor.format('MMM YY'),
      startDate: cursor.startOf('month').format('YYYY-MM-DD'),
      endDate: cursor.endOf('month').format('YYYY-MM-DD'),
    })
    cursor = cursor.add(1, 'month')
  }

  return months
}

/**
 * Single monthly trend data point from pre-aggregated query results.
 * @param {{ period: string, label: string }} monthBucket
 * @param {{ income?: number, expense?: number }} [incomeExpense]
 * @param {number} [investmentIn]
 * @param {number} [investmentOut]
 */
export function mapMonthlyTrendEntry(
  monthBucket,
  incomeExpense = {},
  investmentIn = 0,
  investmentOut = 0,
) {
  const income = incomeExpense.income ?? 0
  const expense = incomeExpense.expense ?? 0

  return {
    period: monthBucket.period,
    label: monthBucket.label,
    income,
    expense,
    savings: income - expense,
    investmentFlow: (investmentIn ?? 0) - (investmentOut ?? 0),
  }
}

/**
 * Build full monthly trends series from month buckets and per-month stats.
 * @param {Array<{ period: string, label: string, startDate: string, endDate: string }>} monthBuckets
 * @param {Map<string, { income?: number, expense?: number, investmentIn?: number, investmentOut?: number }>} statsByPeriodKey
 */
export function buildMonthlyTrendsSeries(monthBuckets, statsByPeriodKey) {
  return monthBuckets.map((m) => {
    const stats = statsByPeriodKey.get(m.period) ?? {}
    return mapMonthlyTrendEntry(
      m,
      stats,
      stats.investmentIn ?? 0,
      stats.investmentOut ?? 0,
    )
  })
}
