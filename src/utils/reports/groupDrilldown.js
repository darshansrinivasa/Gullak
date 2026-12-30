/**
 * Nest category spend rows under group totals with percent shares.
 * @param {Array<{ group_name?: string, category_name?: string, amount?: number }>} rows
 */
export function aggregateGroupDrilldown(rows = []) {
  const byGroup = new Map()
  for (const r of rows) {
    const key = r.group_name || 'Uncategorized'
    const prev = byGroup.get(key) ?? []
    prev.push({
      category: r.category_name || 'Uncategorized',
      amount: Number(r.amount ?? 0) || 0,
    })
    byGroup.set(key, prev)
  }

  const groupTotals = new Map()
  for (const [group, cats] of byGroup.entries()) {
    groupTotals.set(
      group,
      cats.reduce((s, c) => s + (c.amount ?? 0), 0),
    )
  }
  const grandTotal = Array.from(groupTotals.values()).reduce((s, v) => s + v, 0)

  return Array.from(byGroup.entries())
    .map(([group, cats]) => {
      const total = groupTotals.get(group) ?? 0
      const categories = cats
        .map((c) => ({
          category: c.category,
          amount: c.amount,
          percent: total > 0 ? (c.amount / total) * 100 : 0,
        }))
        .sort((a, b) => b.amount - a.amount)
      return {
        group,
        amount: total,
        percent: grandTotal > 0 ? (total / grandTotal) * 100 : 0,
        categories,
      }
    })
    .sort((a, b) => b.amount - a.amount)
}
