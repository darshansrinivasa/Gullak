import dayjs from 'dayjs'

/**
 * Resolve report filter dates to an inclusive YYYY-MM-DD range.
 * @param {Object} [filters]
 * @param {string} [filters.startDate]
 * @param {string} [filters.endDate]
 * @param {number} [filters.month]
 * @param {number} [filters.year]
 */
export function resolveDateRange(filters = {}) {
  const { month, year, startDate, endDate } = filters

  if (startDate && endDate) {
    return { startDate, endDate }
  }

  if (month && year) {
    const start = dayjs()
      .year(year)
      .month(month - 1)
      .startOf('month')
    return {
      startDate: start.format('YYYY-MM-DD'),
      endDate: start.endOf('month').format('YYYY-MM-DD'),
    }
  }

  const now = dayjs()
  return {
    startDate: now.startOf('month').format('YYYY-MM-DD'),
    endDate: now.endOf('month').format('YYYY-MM-DD'),
  }
}

/**
 * Normalize trend month count to 6 or 12.
 * @param {number} [trendMonths]
 */
export function normalizeTrendMonths(trendMonths) {
  return trendMonths === 12 ? 12 : 6
}
