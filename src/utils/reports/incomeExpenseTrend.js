import dayjs from 'dayjs'

/**
 * Map SQL grouped income/expense rows to trend chart points.
 * @param {Array<{ period_key: string, income?: number, expense?: number }>} rows
 */
export function mapIncomeExpenseTrendRows(rows = []) {
  return rows.map((row) => {
    const income = row.income ?? 0
    const expense = row.expense ?? 0
    const label = dayjs(`${row.period_key}-01`).format('MMM YY')
    return {
      period: row.period_key,
      label,
      income,
      expense,
      savings: income - expense,
    }
  })
}
