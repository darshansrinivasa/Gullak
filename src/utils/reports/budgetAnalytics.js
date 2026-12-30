import dayjs from 'dayjs'
import { buildBudgetReportSection } from './budgetReport.js'

export function resolveBudgetMonthFromFilters(filters = {}) {
  const { month, year, startDate, endDate } = filters
  if (month && year) {
    return { month: Number(month), year: Number(year) }
  }
  const end = endDate || startDate
  if (end) {
    const d = dayjs(end)
    return { month: d.month() + 1, year: d.year() }
  }
  const now = dayjs()
  return { month: now.month() + 1, year: now.year() }
}

export function monthDateRange(month, year) {
  const start = dayjs()
    .year(year)
    .month(month - 1)
    .startOf('month')
  return {
    startDate: start.format('YYYY-MM-DD'),
    endDate: start.endOf('month').format('YYYY-MM-DD'),
  }
}

function budgetStatus(
  actual,
  budgeted,
  usagePercent,
  thresholdPercent,
  thresholdEnabled = true,
) {
  if (actual > budgeted) return 'exceeded'
  if (budgeted > 0 && actual === budgeted) return 'fully_utilized'
  if (!thresholdEnabled) return 'ok'
  if (usagePercent >= thresholdPercent) return 'near_limit'
  return 'ok'
}

function categoriesById(categories = []) {
  return new Map(categories.map((category) => [category.id, category]))
}

/**
 * Actual expense totals per category for a calendar month.
 * Counts expense + investment transactions.
 * @param {Array<Object>} transactions
 * @param {string} userId
 * @param {string} startDate
 * @param {string} endDate
 */
export function aggregateActualSpentByCategoryIdFromTransactions(
  transactions = [],
  userId,
  startDate,
  endDate,
) {
  const spentByCategoryId = {}

  for (const transaction of transactions) {
    if (transaction.userId !== userId) continue

    const date = transaction.date ?? transaction.transaction_date
    if (!date || date < startDate || date > endDate) continue
    if (!['expense', 'investment'].includes(transaction.type)) continue
    if (!transaction.categoryId) continue

    const amount = Number(transaction.amount ?? 0) || 0
    spentByCategoryId[transaction.categoryId] =
      (spentByCategoryId[transaction.categoryId] ?? 0) + amount
  }

  return spentByCategoryId
}

/**
 * Budget dashboard payload from budget rows, categories, and spend totals.
 * @param {Array<Object>} budgets
 * @param {Array<Object>} categories
 * @param {Record<string, number>} spentByCategoryId
 * @param {number} month
 * @param {number} year
 */
export function buildBudgetDashboardFromReads(
  budgets = [],
  categories = [],
  spentByCategoryId = {},
  month,
  year,
) {
  const { startDate, endDate } = monthDateRange(month, year)
  const categoryMap = categoriesById(categories)

  const rows = budgets.map((budget) => {
    const category = categoryMap.get(budget.categoryId)
    const name = category?.name ?? 'Unknown'
    const actual = Number(spentByCategoryId[budget.categoryId] ?? 0) || 0
    const budgeted = budget.monthlyLimit
    const remaining = budgeted - actual
    const usagePercent =
      budgeted > 0 ? (actual / budgeted) * 100 : actual > 0 ? 100 : 0
    const threshold = budget.warningThreshold ?? 80
    const thresholdEnabled = budget.thresholdEnabled !== false
    const variance = actual - budgeted

    return {
      budgetId: budget.id,
      categoryId: budget.categoryId,
      categoryName: name,
      color: category?.color ?? '',
      budgeted,
      actual,
      remaining,
      usagePercent,
      variance,
      warningThreshold: threshold,
      thresholdEnabled,
      status: budgetStatus(
        actual,
        budgeted,
        usagePercent,
        threshold,
        thresholdEnabled,
      ),
    }
  })

  const totalBudgeted = rows.reduce((sum, row) => sum + row.budgeted, 0)
  const totalSpentOnBudgeted = rows.reduce((sum, row) => sum + row.actual, 0)
  const remaining = totalBudgeted - totalSpentOnBudgeted
  const usagePercent =
    totalBudgeted > 0 ? (totalSpentOnBudgeted / totalBudgeted) * 100 : 0

  const warnings = []
  for (const row of rows) {
    if (!row.thresholdEnabled) continue
    if (row.status === 'exceeded') {
      warnings.push({
        level: 'error',
        categoryName: row.categoryName,
        message: `Budget exceeded by ${(row.actual - row.budgeted).toFixed(2)}`,
      })
    } else if (row.status === 'near_limit') {
      warnings.push({
        level: 'warn',
        categoryName: row.categoryName,
        message: `${Math.round(row.usagePercent)}% of budget used (warning at ${row.warningThreshold}%)`,
      })
    }
  }

  return {
    month,
    year,
    period: { startDate, endDate },
    summary: {
      totalBudgeted,
      totalSpent: totalSpentOnBudgeted,
      remaining,
      usagePercent,
    },
    rows,
    warnings,
  }
}

/**
 * Reports budget analytics bundle from routed reads.
 * @param {Array<Object>} budgets
 * @param {Array<Object>} categories
 * @param {Array<Object>} transactions
 * @param {Object} filters
 */
export function buildReportBudgetAnalytics(
  budgets = [],
  categories = [],
  transactions = [],
  filters = {},
) {
  const { month, year } = resolveBudgetMonthFromFilters(filters)
  const { startDate, endDate } = monthDateRange(month, year)
  const spentByCategoryId = aggregateActualSpentByCategoryIdFromTransactions(
    transactions,
    filters.userId,
    startDate,
    endDate,
  )
  const dashboard = buildBudgetDashboardFromReads(
    budgets,
    categories,
    spentByCategoryId,
    month,
    year,
  )
  return buildBudgetReportSection(dashboard, month, year)
}
