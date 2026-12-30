/**
 * Combine account metadata with per-account transaction stats for reports.
 * @param {Array<Object>} accounts
 * @param {Map<string, { income?: number, expense?: number, transactionCount?: number }>} statsByAccountId
 * @param {{ accountId?: string }} [filters]
 */
export function buildAccountAnalyticsRows(
  accounts,
  statsByAccountId,
  filters = {},
) {
  const accountFilter = filters.accountId

  return accounts
    .filter((a) => !accountFilter || a.id === accountFilter)
    .map((account) => {
      const stats = statsByAccountId.get(account.id) ?? {
        income: 0,
        expense: 0,
        transactionCount: 0,
      }

      return {
        accountId: account.id,
        accountName: account.accountName,
        providerName: account.providerName,
        accountType: account.accountType,
        balance: account.currentBalance,
        income: stats.income ?? 0,
        expense: stats.expense ?? 0,
        spendingTotal: stats.expense ?? 0,
        transactionCount: stats.transactionCount ?? 0,
      }
    })
    .sort((a, b) => b.spendingTotal - a.spendingTotal)
}
