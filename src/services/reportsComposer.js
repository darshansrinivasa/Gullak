import dayjs from 'dayjs'
import { fetchAccountsByUserId } from './accountApi.js'
import { fetchBudgetsByUserId } from './budgetApi.js'
import {
  fetchCategoriesByUserId,
  fetchCategoryGroupsByUserId,
} from './categoryApi.js'
import { fetchGoalSummaries } from './goalApi.js'
import { fetchNetWorthHistory } from './netWorthApi.js'
import { fetchReconciliationsByAccountId } from './reconciliationApi.js'
import { fetchTransactionsByUserId } from './transactionApi.js'
import { fetchAccountAnalyticsStats } from '../platform/web/financeReads.js'
import {
  resolveDateRange,
  normalizeTrendMonths,
  resolveBudgetMonthFromFilters,
} from '../utils/reports/index.js'
import {
  buildReportMeta,
  buildReportSummary,
  buildReportIncomeExpenseTrend,
  buildReportMonthlyTrends,
  buildReportCategoryBreakdown,
  buildReportGroupBreakdown,
  buildReportGroupDrilldown,
  buildReportBudgetAnalyticsFromReads,
  buildReportReconciliationSummaryFromReads,
  buildReportNetWorthSection,
  buildReportGoalAnalytics,
  buildReportAccountAnalytics,
  buildReportInvestmentAnalytics,
  buildReportRdProgress,
  mergeComposedReportsBundle,
} from '../utils/reports/reportBundle.js'

export {
  REPORT_BUNDLE_SECTION_KEYS,
  buildReportMeta,
  buildReportSummary,
  buildReportIncomeExpenseTrend,
  buildReportMonthlyTrends,
  buildReportCategoryBreakdown,
  buildReportGroupBreakdown,
  buildReportGroupDrilldown,
  buildReportBudgetAnalyticsFromReads,
  buildReportReconciliationSummaryFromReads,
  buildReportNetWorthSection,
  buildReportGoalAnalytics,
  buildReportAccountAnalytics,
  buildReportInvestmentAnalytics,
  buildReportRdProgress,
  mergeComposedReportsBundle,
} from '../utils/reports/reportBundle.js'

async function fetchBaseBundle(userId, filters = {}) {
  return { accountAnalytics: await fetchAccountAnalyticsStats(userId, filters) }
}

async function fetchReconciliationsForUser(
  accounts = [],
  userId,
  readOptions = {},
) {
  if (!accounts.length) return []

  const lists = await Promise.all(
    accounts.map((account) =>
      fetchReconciliationsByAccountId(account.id, {
        userId,
        limit: 500,
        ...readOptions,
      }),
    ),
  )
  return lists.flat()
}

/**
 * Compose the reports analytics bundle from the loaded finance data.
 *
 * @param {string} userId
 * @param {import('../utils/reportFilters.js').ReportFilters} filters
 */
export async function composeReportsAnalytics(
  userId,
  filters = {},
  readOptions = {},
) {
  const normalized = {
    ...filters,
    userId,
    trendMonths: normalizeTrendMonths(filters.trendMonths),
  }
  const { startDate, endDate } = resolveDateRange(normalized)
  const { month, year } = resolveBudgetMonthFromFilters(normalized)

  const [
    baseBundle,
    accounts,
    transactions,
    categories,
    categoryGroups,
    budgets,
    goalSummaries,
    netWorthHistory,
  ] = await Promise.all([
    fetchBaseBundle(userId, filters),
    fetchAccountsByUserId(userId, readOptions),
    fetchTransactionsByUserId(userId, readOptions),
    fetchCategoriesByUserId(userId, readOptions),
    fetchCategoryGroupsByUserId(userId, readOptions),
    fetchBudgetsByUserId(userId, { month, year, ...readOptions }),
    fetchGoalSummaries(userId, readOptions),
    fetchNetWorthHistory(userId, { startDate, endDate, ...readOptions }),
  ])

  const reconciliations = await fetchReconciliationsForUser(
    accounts,
    userId,
    readOptions,
  )

  return mergeComposedReportsBundle(baseBundle, {
    meta: buildReportMeta(filters, userId),
    summary: buildReportSummary(transactions, normalized),
    incomeExpenseTrend: buildReportIncomeExpenseTrend(transactions, normalized),
    categoryBreakdown: buildReportCategoryBreakdown(
      transactions,
      categories,
      normalized,
    ),
    groupBreakdown: buildReportGroupBreakdown(
      transactions,
      categories,
      categoryGroups,
      normalized,
    ),
    groupDrilldown: buildReportGroupDrilldown(
      transactions,
      categories,
      categoryGroups,
      normalized,
    ),
    monthlyTrends: buildReportMonthlyTrends(transactions, accounts, normalized),
    budgetAnalytics: buildReportBudgetAnalyticsFromReads(
      budgets,
      categories,
      transactions,
      normalized,
    ),
    reconciliationSummary: buildReportReconciliationSummaryFromReads(
      accounts,
      reconciliations,
      normalized,
    ),
    netWorth: buildReportNetWorthSection(netWorthHistory),
    goalAnalytics: buildReportGoalAnalytics(goalSummaries, accounts),
    accountAnalytics: buildReportAccountAnalytics(
      accounts,
      baseBundle.accountAnalytics,
      normalized,
    ),
    investmentAnalytics: buildReportInvestmentAnalytics(accounts),
    rdProgress: buildReportRdProgress(accounts, dayjs()),
  })
}
