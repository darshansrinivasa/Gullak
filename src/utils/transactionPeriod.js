import dayjs from 'dayjs'

/** @typedef {'month' | 'last_3_months' | 'last_6_months' | 'this_year' | 'all'} TransactionPeriodPreset */

/**
 * @typedef {Object} TransactionPeriod
 * @property {TransactionPeriodPreset} preset
 * @property {number} [month] 1-12, only used when preset === 'month'
 * @property {number} [year]  full year, only used when preset === 'month'
 */

export const TRANSACTION_PERIOD_PRESETS = [
  { value: 'month', label: 'Monthly' },
  { value: 'last_3_months', label: 'Last 3 months' },
  { value: 'last_6_months', label: 'Last 6 months' },
  { value: 'this_year', label: 'This year' },
  { value: 'all', label: 'All time' },
]

export function getDefaultTransactionPeriod() {
  const now = dayjs()
  return { preset: 'month', month: now.month() + 1, year: now.year() }
}

/**
 * Resolve a period to an inclusive YYYY-MM-DD range, or null for "all time".
 * @param {TransactionPeriod} period
 * @returns {{ startDate: string, endDate: string } | null}
 */
export function resolvePeriodRange(period) {
  const now = dayjs()

  switch (period?.preset) {
    case 'all':
      return null
    case 'last_3_months':
      return {
        startDate: now
          .subtract(2, 'month')
          .startOf('month')
          .format('YYYY-MM-DD'),
        endDate: now.endOf('month').format('YYYY-MM-DD'),
      }
    case 'last_6_months':
      return {
        startDate: now
          .subtract(5, 'month')
          .startOf('month')
          .format('YYYY-MM-DD'),
        endDate: now.endOf('month').format('YYYY-MM-DD'),
      }
    case 'this_year':
      return {
        startDate: now.startOf('year').format('YYYY-MM-DD'),
        endDate: now.endOf('year').format('YYYY-MM-DD'),
      }
    case 'month':
    default: {
      const month = period?.month ?? now.month() + 1
      const year = period?.year ?? now.year()
      const start = dayjs()
        .year(year)
        .month(month - 1)
        .startOf('month')
      return {
        startDate: start.format('YYYY-MM-DD'),
        endDate: start.endOf('month').format('YYYY-MM-DD'),
      }
    }
  }
}

/**
 * Human-readable label for the active period (used in headings/empty states).
 * @param {TransactionPeriod} period
 */
export function formatPeriodLabel(period) {
  switch (period?.preset) {
    case 'all':
      return 'All time'
    case 'last_3_months':
      return 'Last 3 months'
    case 'last_6_months':
      return 'Last 6 months'
    case 'this_year':
      return dayjs().format('YYYY')
    case 'month':
    default: {
      const month = period?.month ?? dayjs().month() + 1
      const year = period?.year ?? dayjs().year()
      return dayjs()
        .year(year)
        .month(month - 1)
        .format('MMMM YYYY')
    }
  }
}

function transactionDate(transaction) {
  return transaction?.date ?? transaction?.transaction_date ?? ''
}

/**
 * Filter transactions to those inside the period (inclusive). "All time" returns all.
 * @param {Array<Object>} transactions
 * @param {TransactionPeriod} period
 */
export function filterTransactionsByPeriod(transactions = [], period) {
  const range = resolvePeriodRange(period)
  if (!range) return transactions

  const { startDate, endDate } = range
  return transactions.filter((t) => {
    const date = transactionDate(t)
    return Boolean(date) && date >= startDate && date <= endDate
  })
}

/**
 * Shift the selected month forward/backward. Switches to 'month' preset.
 * @param {TransactionPeriod} period
 * @param {number} delta number of months to move (negative = past)
 * @returns {TransactionPeriod}
 */
export function stepPeriodMonth(period, delta) {
  const now = dayjs()
  const base = dayjs()
    .year(period?.year ?? now.year())
    .month((period?.month ?? now.month() + 1) - 1)
    .add(delta, 'month')
  return { preset: 'month', month: base.month() + 1, year: base.year() }
}

/**
 * Apply a preset, preserving the selected month when switching back to 'month'.
 * @param {TransactionPeriod} period
 * @param {TransactionPeriodPreset} preset
 * @returns {TransactionPeriod}
 */
export function applyPeriodPreset(period, preset) {
  if (preset === 'month') {
    const now = dayjs()
    return {
      preset: 'month',
      month: period?.month ?? now.month() + 1,
      year: period?.year ?? now.year(),
    }
  }
  return { ...period, preset }
}
