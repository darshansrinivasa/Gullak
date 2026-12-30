/**
 * Export-ready report architecture (PDF / CSV — not implemented yet).
 * Reports page and reportService return data shaped for these sections.
 */

/** @typedef {'summary' | 'incomeExpense' | 'categories' | 'accounts' | 'investments' | 'trends' | 'insights'} ReportSectionKey */

export const REPORT_SECTIONS = /** @type {const} */ ([
  'summary',
  'incomeExpense',
  'categories',
  'accounts',
  'investments',
  'trends',
  'insights',
])

/** Future export formats */
export const EXPORT_FORMATS = /** @type {const} */ (['pdf', 'csv'])

/**
 * @typedef {Object} ReportExportManifest
 * @property {string} userId
 * @property {string} generatedAt
 * @property {ReportSectionKey[]} sections
 * @property {import('../../utils/reportFilters.js').ReportFilters} filters
 */

/** Placeholder — wire to export service when implemented */
export function createExportManifest(
  userId,
  filters,
  sections = REPORT_SECTIONS,
) {
  return {
    userId,
    generatedAt: new Date().toISOString(),
    sections: [...sections],
    filters,
  }
}
