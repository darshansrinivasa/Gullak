import { resolveDateRange, normalizeTrendMonths } from './reportFilters.js'

/**
 * Roll up reconciliation rows into period summary stats.
 * Rows must be ordered by created_at DESC (newest first) for lastReconciledAt.
 * @param {Array<{ difference?: number, created_at?: string, account_id: string, account_name?: string }>} rows
 * @param {{ startDate: string, endDate: string }} period
 */
export function aggregateReconciliationSummary(rows = [], period) {
  let count = 0
  let totalAdjustments = 0
  let totalIncrease = 0
  let totalDecrease = 0

  const byAccount = new Map()

  for (const r of rows) {
    const diff = Number(r.difference ?? 0) || 0
    count += 1
    totalAdjustments += diff
    if (diff > 0) totalIncrease += diff
    if (diff < 0) totalDecrease += Math.abs(diff)

    const prev = byAccount.get(r.account_id) ?? {
      accountId: r.account_id,
      accountName: r.account_name,
      count: 0,
      netAdjustment: 0,
      lastReconciledAt: null,
    }

    prev.count += 1
    prev.netAdjustment += diff
    if (!prev.lastReconciledAt) prev.lastReconciledAt = r.created_at
    byAccount.set(r.account_id, prev)
  }

  return {
    period,
    count,
    totalAdjustments,
    totalIncrease,
    totalDecrease,
    byAccount: Array.from(byAccount.values()).sort(
      (a, b) => Math.abs(b.netAdjustment) - Math.abs(a.netAdjustment),
    ),
  }
}

/**
 * Map reconciliation API reads into rows for aggregateReconciliationSummary.
 * @param {Array<{ id: string, accountName?: string }>} accounts
 * @param {Array<{ accountId: string, difference?: number, createdAt?: string }>} reconciliations
 * @param {{ startDate: string, endDate: string }} period
 */
export function mapReconciliationReadsToSummaryRows(
  accounts = [],
  reconciliations = [],
  period,
) {
  const { startDate, endDate } = period
  const accountNameById = new Map(
    accounts.map((account) => [account.id, account.accountName]),
  )

  return reconciliations
    .filter((reconciliation) => {
      const date = String(reconciliation.createdAt ?? '').slice(0, 10)
      return date >= startDate && date <= endDate
    })
    .map((reconciliation) => ({
      difference: reconciliation.difference,
      created_at: reconciliation.createdAt,
      account_id: reconciliation.accountId,
      account_name: accountNameById.get(reconciliation.accountId),
    }))
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
}

/**
 * Reconciliation summary for reports from routed account + reconciliation reads.
 * @param {Array<Object>} accounts
 * @param {Array<Object>} reconciliations
 * @param {Object} filters
 */
export function buildReportReconciliationSummaryFromReads(
  accounts = [],
  reconciliations = [],
  filters = {},
) {
  const normalized = {
    ...filters,
    trendMonths: normalizeTrendMonths(filters.trendMonths),
  }
  const period = resolveDateRange(normalized)
  const rows = mapReconciliationReadsToSummaryRows(
    accounts,
    reconciliations,
    period,
  )
  return aggregateReconciliationSummary(rows, period)
}
