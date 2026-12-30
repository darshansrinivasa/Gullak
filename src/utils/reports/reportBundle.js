import { resolveDateRange, normalizeTrendMonths } from './reportFilters.js'
import { computeNetWorthGrowthSummary } from './netWorth.js'
import {
  buildGoalReportAnalytics,
  computeUnlinkedInvestmentTotal,
} from './goalReport.js'
import { buildAccountAnalyticsRows } from './accountAnalytics.js'
import { computeInvestmentAnalytics } from './investmentAnalytics.js'
import { computeRdProgressInsights } from './rdProgress.js'
import {
  buildFinancialSummaryFromTransactions,
  aggregateIncomeExpenseTrendFromTransactions,
  aggregateMonthlyTrendsFromTransactions,
} from './transactionAnalytics.js'
import {
  aggregateCategoryBreakdownFromTransactions,
  aggregateGroupBreakdownFromTransactions,
  aggregateGroupDrilldownFromTransactions,
} from './categoryAnalytics.js'
import { buildReportBudgetAnalytics } from './budgetAnalytics.js'

/** Keys required on the full reports analytics bundle. */
export const REPORT_BUNDLE_SECTION_KEYS = [
  'meta',
  'summary',
  'incomeExpenseTrend',
  'categoryBreakdown',
  'groupBreakdown',
  'groupDrilldown',
  'accountAnalytics',
  'investmentAnalytics',
  'rdProgress',
  'monthlyTrends',
  'budgetAnalytics',
  'goalAnalytics',
  'reconciliationSummary',
  'netWorth',
]

/**
 * Report meta block (date range + generation timestamp).
 * @param {Object} filters
 * @param {string} userId
 */
export function buildReportMeta(filters = {}, userId) {
  const normalized = {
    ...filters,
    userId,
    trendMonths: normalizeTrendMonths(filters.trendMonths),
  }
  const { startDate, endDate } = resolveDateRange(normalized)

  return {
    startDate,
    endDate,
    trendMonths: normalized.trendMonths,
    generatedAt: new Date().toISOString(),
  }
}

/**
 * Net worth history + growth summary for the reports bundle.
 * @param {Array<{ snapshotDate: string, netWorth: number }>} history
 */
export function buildReportNetWorthSection(history = []) {
  return {
    history,
    growth: computeNetWorthGrowthSummary(history),
  }
}

/**
 * Goal analytics for the reports bundle.
 * @param {Array<Object>} goalSummaries
 * @param {Array<Object>} accounts
 */
export function buildReportGoalAnalytics(goalSummaries = [], accounts = []) {
  return buildGoalReportAnalytics(
    goalSummaries,
    computeUnlinkedInvestmentTotal(accounts),
  )
}

/**
 * Account analytics using accounts plus per-account transaction stats.
 * @param {Array<Object>} accounts
 * @param {Array<{ accountId: string, income?: number, expense?: number, transactionCount?: number }>} accountStats
 * @param {Object} filters
 */
export function buildReportAccountAnalytics(
  accounts = [],
  accountStats = [],
  filters = {},
) {
  const statsByAccountId = new Map(
    accountStats.map((row) => [
      row.accountId,
      {
        income: row.income ?? 0,
        expense: row.expense ?? 0,
        transactionCount: row.transactionCount ?? 0,
      },
    ]),
  )
  return buildAccountAnalyticsRows(accounts, statsByAccountId, filters)
}

/**
 * Investment portfolio analytics from account holdings.
 * @param {Array<Object>} accounts
 */
export function buildReportInvestmentAnalytics(accounts = []) {
  return computeInvestmentAnalytics(accounts)
}

/**
 * RD progress insights from account holdings.
 * @param {Array<Object>} accounts
 * @param {import('dayjs').Dayjs} [now]
 */
export function buildReportRdProgress(accounts = [], now) {
  return computeRdProgressInsights(accounts, now)
}

/**
 * Financial summary from routed transaction reads.
 * @param {Array<Object>} transactions
 * @param {Object} filters
 */
export function buildReportSummary(transactions = [], filters = {}) {
  return buildFinancialSummaryFromTransactions(transactions, filters)
}

/**
 * Income vs expense trend from routed transaction reads.
 * @param {Array<Object>} transactions
 * @param {Object} filters
 */
export function buildReportIncomeExpenseTrend(transactions = [], filters = {}) {
  return aggregateIncomeExpenseTrendFromTransactions(transactions, filters)
}

/**
 * Monthly trends from routed transaction + account reads.
 * @param {Array<Object>} transactions
 * @param {Array<Object>} accounts
 * @param {Object} filters
 */
export function buildReportMonthlyTrends(
  transactions = [],
  accounts = [],
  filters = {},
) {
  return aggregateMonthlyTrendsFromTransactions(transactions, accounts, filters)
}

/**
 * Category spend breakdown from routed reads.
 * @param {Array<Object>} transactions
 * @param {Array<Object>} categories
 * @param {Object} filters
 */
export function buildReportCategoryBreakdown(
  transactions = [],
  categories = [],
  filters = {},
) {
  return aggregateCategoryBreakdownFromTransactions(
    transactions,
    categories,
    filters,
  )
}

/**
 * Category-group spend breakdown from routed reads.
 * @param {Array<Object>} transactions
 * @param {Array<Object>} categories
 * @param {Array<Object>} categoryGroups
 * @param {Object} filters
 */
export function buildReportGroupBreakdown(
  transactions = [],
  categories = [],
  categoryGroups = [],
  filters = {},
) {
  return aggregateGroupBreakdownFromTransactions(
    transactions,
    categories,
    categoryGroups,
    filters,
  )
}

/**
 * Nested group → category spend breakdown from routed reads.
 * @param {Array<Object>} transactions
 * @param {Array<Object>} categories
 * @param {Array<Object>} categoryGroups
 * @param {Object} filters
 */
export function buildReportGroupDrilldown(
  transactions = [],
  categories = [],
  categoryGroups = [],
  filters = {},
) {
  return aggregateGroupDrilldownFromTransactions(
    transactions,
    categories,
    categoryGroups,
    filters,
  )
}

/**
 * Budget analytics for reports from routed budget, category, and transaction reads.
 * @param {Array<Object>} budgets
 * @param {Array<Object>} categories
 * @param {Array<Object>} transactions
 * @param {Object} filters
 */
export function buildReportBudgetAnalyticsFromReads(
  budgets = [],
  categories = [],
  transactions = [],
  filters = {},
) {
  return buildReportBudgetAnalytics(budgets, categories, transactions, filters)
}

export { buildReportReconciliationSummaryFromReads } from './reconciliation.js'

/**
 * Overlay composer-owned sections onto the base report bundle.
 * @param {Object} baseBundle
 * @param {Object} overlays
 */
export function mergeComposedReportsBundle(baseBundle, overlays) {
  return {
    ...baseBundle,
    meta: overlays.meta,
    summary: overlays.summary,
    incomeExpenseTrend: overlays.incomeExpenseTrend,
    categoryBreakdown: overlays.categoryBreakdown,
    groupBreakdown: overlays.groupBreakdown,
    groupDrilldown: overlays.groupDrilldown,
    budgetAnalytics: overlays.budgetAnalytics,
    reconciliationSummary: overlays.reconciliationSummary,
    monthlyTrends: overlays.monthlyTrends,
    netWorth: overlays.netWorth,
    goalAnalytics: overlays.goalAnalytics,
    accountAnalytics: overlays.accountAnalytics,
    investmentAnalytics: overlays.investmentAnalytics,
    rdProgress: overlays.rdProgress,
  }
}
