export const BUDGET_SORT_OPTIONS = [
  { value: '', label: 'Default order' },
  { value: 'usage_desc', label: 'Usage % (high → low)' },
  { value: 'spent_desc', label: 'Spent (high → low)' },
  { value: 'remaining_asc', label: 'Remaining (low → high)' },
  { value: 'name', label: 'Category (A–Z)' },
]

export function sortBudgetRows(rows = [], key) {
  if (!key) return rows
  const list = [...rows]
  switch (key) {
    case 'usage_desc':
      return list.sort((a, b) => b.usagePercent - a.usagePercent)
    case 'spent_desc':
      return list.sort((a, b) => b.actual - a.actual)
    case 'remaining_asc':
      return list.sort((a, b) => a.remaining - b.remaining)
    case 'name':
      return list.sort((a, b) =>
        String(a.categoryName ?? '').localeCompare(
          String(b.categoryName ?? ''),
        ),
      )
    default:
      return list
  }
}

/** Colour level for a budget: 'over', 'near' (past its warning level) or 'ok'. */
export function budgetLevel({
  spent,
  limit,
  warnAt = 85,
  warningsOn = true,
}) {
  if (spent > limit) return 'over'
  // Spending exactly the limit is on plan (rent, for example), not a warning.
  if (spent === limit) return 'ok'
  if (warningsOn && limit > 0 && (spent / limit) * 100 >= warnAt) return 'near'
  return 'ok'
}
