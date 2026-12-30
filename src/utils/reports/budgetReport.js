/**
 * Compact budget analytics bundle for Reports + dashboard widget.
 * @param {Object} dash - Output shape from getBudgetDashboard
 * @param {number} month
 * @param {number} year
 */
export function buildBudgetReportSection(dash, month, year) {
  const overspending = dash.rows
    .filter((r) => r.variance > 0)
    .sort((a, b) => b.variance - a.variance)
    .map((r) => ({
      categoryName: r.categoryName,
      categoryId: r.categoryId,
      budgeted: r.budgeted,
      actual: r.actual,
      variance: r.variance,
    }))

  const highestUsage = [...dash.rows]
    .filter((r) => r.budgeted > 0)
    .sort((a, b) => b.usagePercent - a.usagePercent)
    .slice(0, 5)
    .map((r) => ({
      categoryName: r.categoryName,
      categoryId: r.categoryId,
      usagePercent: r.usagePercent,
      budgeted: r.budgeted,
      actual: r.actual,
    }))

  const savingsOpportunities = dash.rows
    .filter((r) => r.budgeted > 0 && r.usagePercent < 70 && r.remaining > 0)
    .sort((a, b) => b.remaining - a.remaining)
    .slice(0, 5)
    .map((r) => ({
      categoryName: r.categoryName,
      remaining: r.remaining,
      usagePercent: r.usagePercent,
      budgeted: r.budgeted,
      actual: r.actual,
    }))

  const exceededCount = dash.rows.filter((r) => r.status === 'exceeded').length
  const nearLimitRows = dash.rows.filter(
    (r) => r.thresholdEnabled && r.status === 'near_limit',
  )
  const firstExceeded = dash.rows.find((r) => r.status === 'exceeded')

  return {
    month,
    year,
    period: dash.period,
    summary: dash.summary,
    budgetVsActual: dash.rows.map((r) => ({
      categoryName: r.categoryName,
      budgeted: r.budgeted,
      actual: r.actual,
      variance: r.variance,
      usagePercent: r.usagePercent,
      status: r.status,
      warningThreshold: r.warningThreshold,
      thresholdEnabled: r.thresholdEnabled,
    })),
    overspending,
    highestUsage,
    savingsOpportunities,
    widget: {
      exceededCount,
      nearLimitSample: nearLimitRows[0]
        ? {
            categoryName: nearLimitRows[0].categoryName,
            usagePercent: Math.round(nearLimitRows[0].usagePercent),
          }
        : null,
      exceededSample: firstExceeded
        ? { categoryName: firstExceeded.categoryName }
        : null,
    },
  }
}
