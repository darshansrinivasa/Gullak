import { filterTransactionsForReport } from './transactionAnalytics.js'
import { aggregateCategoryBreakdown } from './categoryBreakdown.js'
import { aggregateGroupBreakdown } from './groupBreakdown.js'
import { aggregateGroupDrilldown } from './groupDrilldown.js'

function expenseReportFilters(filters = {}) {
  return { ...filters, transactionType: 'expense' }
}

function categoriesById(categories = []) {
  return new Map(categories.map((category) => [category.id, category]))
}

function groupsById(categoryGroups = []) {
  return new Map(categoryGroups.map((group) => [group.id, group]))
}

function categoryForTransaction(transaction, categoryMap) {
  if (!transaction.categoryId) return null
  return categoryMap.get(transaction.categoryId) ?? null
}

/** COALESCE(c.name, t.category) */
function categoryLabelForTransaction(transaction, categoryMap) {
  const category = categoryForTransaction(transaction, categoryMap)
  if (category?.name) return category.name
  return transaction.category ?? null
}

/** COALESCE(g.name, c.group_name, 'Uncategorized') */
function groupLabelForTransaction(transaction, categoryMap, groupMap) {
  const category = categoryForTransaction(transaction, categoryMap)
  if (!category) return 'Uncategorized'

  if (category.groupId && groupMap.has(category.groupId)) {
    const group = groupMap.get(category.groupId)
    if (group?.name) return group.name
  }

  return category.groupName ?? 'Uncategorized'
}

/** COALESCE(c.name, t.category, 'Uncategorized') */
function drilldownCategoryLabel(transaction, categoryMap) {
  return (
    categoryLabelForTransaction(transaction, categoryMap) || 'Uncategorized'
  )
}

function sumExpenseAmountsByKey(transactions, filters, keyForTransaction) {
  const filtered = filterTransactionsForReport(
    transactions,
    expenseReportFilters(filters),
  )
  const amounts = new Map()

  for (const transaction of filtered) {
    const key = keyForTransaction(transaction)
    const mapKey = key ?? '__null__'
    const amount = Number(transaction.amount ?? 0) || 0
    amounts.set(mapKey, (amounts.get(mapKey) ?? 0) + amount)
  }

  return amounts
}

/**
 * Category spend breakdown from transactions + category metadata.
 * @param {Array<Object>} transactions
 * @param {Array<Object>} categories
 * @param {Object} filters
 */
export function aggregateCategoryBreakdownFromTransactions(
  transactions = [],
  categories = [],
  filters = {},
) {
  const categoryMap = categoriesById(categories)
  const amounts = sumExpenseAmountsByKey(transactions, filters, (transaction) =>
    categoryLabelForTransaction(transaction, categoryMap),
  )

  const rows = Array.from(amounts.entries())
    .map(([key, amount]) => ({
      category: key === '__null__' ? null : key,
      amount,
    }))
    .sort((a, b) => b.amount - a.amount)

  return aggregateCategoryBreakdown(rows)
}

/**
 * Category-group spend breakdown from transactions + category/group metadata.
 * @param {Array<Object>} transactions
 * @param {Array<Object>} categories
 * @param {Array<Object>} categoryGroups
 * @param {Object} filters
 */
export function aggregateGroupBreakdownFromTransactions(
  transactions = [],
  categories = [],
  categoryGroups = [],
  filters = {},
) {
  const categoryMap = categoriesById(categories)
  const groupMap = groupsById(categoryGroups)
  const amounts = sumExpenseAmountsByKey(transactions, filters, (transaction) =>
    groupLabelForTransaction(transaction, categoryMap, groupMap),
  )

  const rows = Array.from(amounts.entries())
    .map(([group_name, amount]) => ({ group_name, amount }))
    .sort((a, b) => b.amount - a.amount)

  return aggregateGroupBreakdown(rows)
}

/**
 * Nested group → category spend breakdown.
 * @param {Array<Object>} transactions
 * @param {Array<Object>} categories
 * @param {Array<Object>} categoryGroups
 * @param {Object} filters
 */
export function aggregateGroupDrilldownFromTransactions(
  transactions = [],
  categories = [],
  categoryGroups = [],
  filters = {},
) {
  const categoryMap = categoriesById(categories)
  const groupMap = groupsById(categoryGroups)
  const filtered = filterTransactionsForReport(
    transactions,
    expenseReportFilters(filters),
  )
  const amounts = new Map()

  for (const transaction of filtered) {
    const group_name = groupLabelForTransaction(
      transaction,
      categoryMap,
      groupMap,
    )
    const category_name = drilldownCategoryLabel(transaction, categoryMap)
    const key = `${group_name}\0${category_name}`
    const amount = Number(transaction.amount ?? 0) || 0
    amounts.set(key, (amounts.get(key) ?? 0) + amount)
  }

  const rows = Array.from(amounts.entries()).map(([key, amount]) => {
    const [group_name, category_name] = key.split('\0')
    return { group_name, category_name, amount }
  })

  rows.sort(
    (a, b) => a.group_name.localeCompare(b.group_name) || b.amount - a.amount,
  )

  return aggregateGroupDrilldown(rows)
}
