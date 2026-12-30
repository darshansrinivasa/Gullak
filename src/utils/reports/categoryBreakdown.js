/**
 * Add percent share to grouped category spend rows.
 * @param {Array<{ category?: string, amount?: number }>} rows
 */
export function aggregateCategoryBreakdown(rows = []) {
  const total = rows.reduce((sum, r) => sum + (r.amount ?? 0), 0)

  return rows.map((row) => ({
    category: row.category || 'Uncategorized',
    amount: row.amount ?? 0,
    percent: total > 0 ? ((row.amount ?? 0) / total) * 100 : 0,
  }))
}
