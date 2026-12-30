/**
 * Build income/expense/savings totals from aggregate row data.
 * @param {{ income?: number, expense?: number, transactionCount?: number }} totals
 */
export function summarizeIncomeExpenseTotals(totals = {}) {
  const income = totals.income ?? 0
  const expense = totals.expense ?? 0
  const savings = income - expense
  const savingsRate = income > 0 ? (savings / income) * 100 : 0

  return {
    income,
    expense,
    savings,
    savingsRate: Math.max(0, savingsRate),
    transactionCount: totals.transactionCount ?? 0,
  }
}

/**
 * Financial summary for a period with prior-period comparison.
 * @param {{ income?: number, expense?: number, transactionCount?: number }} currentTotals
 * @param {{ income?: number, expense?: number, transactionCount?: number }} previousTotals
 * @param {{ startDate: string, endDate: string }} period
 */
export function buildFinancialSummary(currentTotals, previousTotals, period) {
  return {
    ...summarizeIncomeExpenseTotals(currentTotals),
    previous: summarizeIncomeExpenseTotals(previousTotals),
    period,
  }
}
