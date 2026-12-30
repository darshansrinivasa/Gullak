export function categoryMatchesQuery(category, query) {
  const q = (query ?? '').trim().toLowerCase()
  if (!q) return true
  return String(category.name ?? '')
    .toLowerCase()
    .includes(q)
}

export function groupMatchesQuery(group, categories, query) {
  const q = (query ?? '').trim().toLowerCase()
  if (!q) return true
  if (
    String(group.name ?? '')
      .toLowerCase()
      .includes(q)
  )
    return true
  return categories.some((c) => categoryMatchesQuery(c, q))
}

/**
 * Active groups of one type with their matching categories. A search that
 * matches the group's own name keeps all of its categories.
 */
export function buildCategoryGroupView(
  groups = [],
  categoriesByGroup,
  { type, query = '' } = {},
) {
  return groups
    .filter((g) => g.type === type && g.isActive)
    .map((group) => {
      const all = categoriesByGroup.get(group.id) ?? []
      const matching = all.filter((c) => categoryMatchesQuery(c, query))
      return {
        group,
        categories: groupMatchesQuery(group, [], query) ? all : matching,
      }
    })
    .filter(
      ({ group, categories }) =>
        categories.length > 0 || groupMatchesQuery(group, [], query),
    )
}
