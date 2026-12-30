import dayjs from 'dayjs'

/** @typedef {'this_month' | 'last_month' | 'last_3_months' | 'last_6_months' | 'this_year' | 'custom'} DateRangePreset */

/**
 * @typedef {Object} ReportFilters
 * @property {DateRangePreset} [preset]
 * @property {string} [startDate]
 * @property {string} [endDate]
 * @property {number} [month]
 * @property {number} [year]
 * @property {string} [accountId]
 * @property {string} [transactionType]
 * @property {6 | 12} [trendMonths]
 */

export const DATE_RANGE_PRESETS = [
  { value: 'this_month', label: 'This month' },
  { value: 'last_month', label: 'Last month' },
  { value: 'last_3_months', label: 'Last 3 months' },
  { value: 'last_6_months', label: 'Last 6 months' },
  { value: 'this_year', label: 'This year' },
  { value: 'custom', label: 'Custom range' },
]

export function getDefaultReportFilters() {
  return { preset: 'last_6_months', accountId: '', transactionType: '' }
}

/**
 * Work out the dates for saved filters. Presets are resolved each time, so
 * "Last 6 months" saved in June does not still mean June's dates in July.
 */
export function resolveReportFilters(filters) {
  const dates =
    filters.preset === 'custom' ? {} : resolvePresetDates(filters.preset)
  return {
    ...filters,
    ...dates,
    trendMonths: filters.preset === 'this_year' ? 12 : 6,
  }
}

export function resolvePresetDates(preset) {
  const now = dayjs()

  switch (preset) {
    case 'last_month': {
      const m = now.subtract(1, 'month')
      return {
        startDate: m.startOf('month').format('YYYY-MM-DD'),
        endDate: m.endOf('month').format('YYYY-MM-DD'),
        month: m.month() + 1,
        year: m.year(),
      }
    }
    case 'last_3_months':
      return {
        startDate: now
          .subtract(2, 'month')
          .startOf('month')
          .format('YYYY-MM-DD'),
        endDate: now.endOf('month').format('YYYY-MM-DD'),
        month: undefined,
        year: undefined,
      }
    case 'last_6_months':
      return {
        startDate: now
          .subtract(5, 'month')
          .startOf('month')
          .format('YYYY-MM-DD'),
        endDate: now.endOf('month').format('YYYY-MM-DD'),
        month: undefined,
        year: undefined,
      }
    case 'this_year':
      return {
        startDate: now.startOf('year').format('YYYY-MM-DD'),
        endDate: now.endOf('year').format('YYYY-MM-DD'),
        month: undefined,
        year: now.year(),
      }
    case 'custom':
      return {}
    case 'this_month':
    default:
      return {
        startDate: now.startOf('month').format('YYYY-MM-DD'),
        endDate: now.endOf('month').format('YYYY-MM-DD'),
        month: now.month() + 1,
        year: now.year(),
      }
  }
}

export function applyMonthYear(month, year) {
  const start = dayjs()
    .year(year)
    .month(month - 1)
    .startOf('month')
  return {
    month,
    year,
    startDate: start.format('YYYY-MM-DD'),
    endDate: start.endOf('month').format('YYYY-MM-DD'),
    preset: 'custom',
  }
}

/** Report query payload — strips empty optional fields. */
export function toReportQueryPayload(filters) {
  const payload = {
    startDate: filters.startDate,
    endDate: filters.endDate,
    trendMonths: filters.trendMonths === 12 ? 12 : 6,
  }

  if (filters.month && filters.year) {
    payload.month = filters.month
    payload.year = filters.year
  }

  if (filters.accountId) payload.accountId = filters.accountId
  if (filters.transactionType) payload.transactionType = filters.transactionType

  return payload
}

export function formatFilterPeriodLabel({ startDate, endDate }) {
  if (!startDate || !endDate) return ''
  const start = dayjs(startDate)
  const end = dayjs(endDate)
  const wholeMonths =
    start.date() === 1 && end.isSame(end.endOf('month'), 'day')
  if (wholeMonths && start.isSame(end, 'month')) return start.format('MMMM YYYY')
  const day = wholeMonths ? '' : 'D '
  const year = start.isSame(end, 'year') ? '' : ' YYYY'
  return `${start.format(`${day}MMM${year}`)} – ${end.format(`${day}MMM YYYY`)}`
}
