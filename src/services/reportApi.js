import { composeReportsAnalytics } from './reportsComposer.js'

/**
 * Fetch the reports analytics bundle.
 * @param {string} userId
 * @param {import('../utils/reportFilters.js').ReportFilters} filters
 */
export async function fetchReportsAnalytics(userId, filters = {}) {
  return composeReportsAnalytics(userId, filters, { activeOnly: false })
}
