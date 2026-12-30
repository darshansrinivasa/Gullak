import { useMemo } from 'react'
import dayjs from 'dayjs'

/**
 * Dashboard metrics from transactions (income/expense only) and account totals.
 * Monthly income/expense use transactions for the selected calendar month (default: current).
 */
export function useFinanceStats(
  transactions,
  { totalBalance, month, year } = {},
) {
  return useMemo(() => {
    const anchor =
      month != null && year != null
        ? dayjs()
            .year(year)
            .month(month - 1)
        : dayjs()

    const monthTransactions = transactions.filter((t) =>
      dayjs(t.date).isSame(anchor, 'month'),
    )

    const monthlyIncome = monthTransactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + Number(t.amount), 0)

    const monthlyExpense = monthTransactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + Number(t.amount), 0)

    const balance = totalBalance != null ? Number(totalBalance) : 0

    const savingsRate =
      monthlyIncome > 0
        ? ((monthlyIncome - monthlyExpense) / monthlyIncome) * 100
        : 0

    return {
      balance,
      monthlyIncome,
      monthlyExpense,
      savingsRate: Math.max(0, savingsRate),
    }
  }, [transactions, totalBalance, month, year])
}
