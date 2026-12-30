/**
 * Add percent share to grouped category-group spend rows.
 * @param {Array<{ group_name?: string, amount?: number }>} rows
 */
export function aggregateGroupBreakdown(rows = []) {
  const total = rows.reduce((sum, r) => sum + (r.amount ?? 0), 0)

  return rows.map((row) => ({
    group: row.group_name || 'Uncategorized',
    amount: row.amount ?? 0,
    percent: total > 0 ? ((row.amount ?? 0) / total) * 100 : 0,
  }))
}
