import dayjs from 'dayjs'

/** Whole days from today until a date; negative when it has passed. */
export function daysUntil(date, now = dayjs()) {
  return dayjs(date).startOf('day').diff(now.startOf('day'), 'day')
}

export function formatDueLabel(days) {
  if (days < 0) return 'Overdue'
  if (days === 0) return 'Due today'
  if (days === 1) return 'Due tomorrow'
  return `Due in ${days} days`
}

/** Active obligations, most urgent (including overdue) first. */
export function getUpcomingPayments(obligations, now = dayjs()) {
  return (obligations ?? [])
    .filter((o) => o.isActive && dayjs(o.dueDate).isValid())
    .map((o) => ({ ...o, days: daysUntil(o.dueDate, now) }))
    .sort((a, b) => a.days - b.days)
}

/**
 * Points for the net worth chart: the last snapshot of each month, ending with
 * today's live value. Falls back to daily points while only one month exists.
 * Months without a snapshot are left out rather than guessed.
 */
export function buildNetWorthPoints(
  history,
  currentNetWorth,
  now = dayjs(),
  months = 6,
) {
  const today = now.format('YYYY-MM-DD')
  const firstDay = now
    .subtract(months - 1, 'month')
    .startOf('month')
    .format('YYYY-MM-DD')

  const daily = (history ?? [])
    .filter((r) => r.snapshotDate >= firstDay && r.snapshotDate < today)
    .sort((a, b) => a.snapshotDate.localeCompare(b.snapshotDate))
    .map((r) => ({ date: r.snapshotDate, value: Number(r.netWorth) || 0 }))
  daily.push({ date: today, value: Number(currentNetWorth) || 0 })

  const byMonth = new Map()
  for (const point of daily) byMonth.set(point.date.slice(0, 7), point)

  if (byMonth.size > 1) {
    return [...byMonth.values()].map((p) => ({
      ...p,
      label: dayjs(p.date).format('MMM'),
    }))
  }
  return daily.map((p) => ({ ...p, label: dayjs(p.date).format('D MMM') }))
}

/** Change across the charted points; percent is null when it has no meaning. */
export function getNetWorthChange(points) {
  if (points.length < 2) return null
  const start = points[0]
  const amount = points[points.length - 1].value - start.value
  return {
    amount,
    percent: start.value > 0 ? (amount / start.value) * 100 : null,
    since: start.label,
  }
}

function sumBetween(transactions, type, start, end) {
  return (transactions ?? []).reduce((sum, t) => {
    if (t.type !== type) return sum
    const date = dayjs(t.date).format('YYYY-MM-DD')
    return date >= start && date <= end ? sum + (Number(t.amount) || 0) : sum
  }, 0)
}

/**
 * Percent change against the same days of last month, so a month that is still
 * in progress is not compared with a complete one. Null when last month had none.
 */
export function compareWithLastMonth(transactions, type, now = dayjs()) {
  const range = (day) => [
    day.startOf('month').format('YYYY-MM-DD'),
    day.format('YYYY-MM-DD'),
  ]
  // On the last day of a month, compare with the whole of last month.
  const lastMonth = now.subtract(1, 'month')
  const lastMonthDay = now.isSame(now.endOf('month'), 'day')
    ? lastMonth.endOf('month')
    : lastMonth
  const previous = sumBetween(transactions, type, ...range(lastMonthDay))
  if (previous <= 0) return null
  const current = sumBetween(transactions, type, ...range(now))
  return ((current - previous) / previous) * 100
}

/** Largest spending groups, with everything after `limit` rolled into one row. */
export function getTopSpending(groupBreakdown, limit = 5) {
  const rows = (groupBreakdown ?? [])
    .filter((r) => r.amount > 0)
    .sort((a, b) => b.amount - a.amount)
    .map((r) => ({ name: r.group, amount: r.amount, percent: r.percent }))
  if (rows.length <= limit + 1) return rows
  const rest = rows.slice(limit)
  return [
    ...rows.slice(0, limit),
    {
      name: `${rest.length} more groups`,
      amount: rest.reduce((sum, r) => sum + r.amount, 0),
      percent: rest.reduce((sum, r) => sum + r.percent, 0),
      isRest: true,
    },
  ]
}

/**
 * Up to three short findings, most urgent first.
 * @param {(amount: number) => string} money - formatter, which may mask amounts
 */
export function buildDashboardInsights({
  payments = [],
  budgets = [],
  spending = [],
  maturities = [],
  income = 0,
  expense = 0,
  money,
}) {
  const insights = []

  const overdue = payments.filter((p) => p.days < 0)
  if (overdue.length > 0) {
    insights.push({
      id: 'overdue',
      tone: 'error',
      to: '/obligations',
      title:
        overdue.length === 1
          ? `${overdue[0].name} is overdue`
          : `${overdue.length} payments are overdue`,
      detail: `${money(overdue.reduce((s, p) => s + Number(p.amount), 0))} to pay`,
    })
  }

  const exceeded = budgets
    .filter((b) => b.status === 'exceeded')
    .sort((a, b) => b.variance - a.variance)
  if (exceeded.length === 1) {
    const [b] = exceeded
    insights.push({
      id: 'over-budget',
      tone: 'error',
      to: '/budgets',
      title: `${b.categoryName} is over budget`,
      detail: `${money(b.actual)} of ${money(b.budgeted)} limit`,
    })
  } else if (exceeded.length > 1) {
    insights.push({
      id: 'over-budget',
      tone: 'error',
      to: '/budgets',
      title: `${exceeded.length} budgets exceeded`,
      detail: `${money(exceeded.reduce((s, b) => s + b.variance, 0))} over in total`,
    })
  }

  const soon = payments.find((p) => p.days >= 0 && p.days <= 7)
  if (soon) {
    insights.push({
      id: 'due-soon',
      tone: 'warning',
      to: '/obligations',
      title: `${soon.name}: ${formatDueLabel(soon.days).toLowerCase()}`,
      detail: `${money(soon.amount)} on ${dayjs(soon.dueDate).format('D MMM YYYY')}`,
    })
  }

  const near = budgets
    .filter((b) => b.status === 'near_limit')
    .sort((a, b) => b.usagePercent - a.usagePercent)[0]
  if (near) {
    insights.push({
      id: 'near-limit',
      tone: 'warning',
      to: '/budgets',
      title: `${near.categoryName} is close to its limit`,
      detail: `${Math.round(near.usagePercent)}% used, ${money(near.budgeted - near.actual)} left`,
    })
  }

  const maturing = maturities.find((m) => m.daysRemaining <= 30)
  if (maturing) {
    insights.push({
      id: 'maturing',
      tone: 'info',
      to: '/investments',
      title: `${maturing.investmentName} matures soon`,
      detail: `${money(maturing.amount)} on ${dayjs(maturing.maturityDate).format('D MMM YYYY')}`,
    })
  }

  if (income > 0 && expense > income) {
    insights.push({
      id: 'overspent',
      tone: 'warning',
      to: '/reports',
      title: 'Spending is above income',
      detail: `${money(expense - income)} more than you earned this month`,
    })
  }

  const top = spending[0]
  if (top && !top.isRest && spending.length > 1 && top.percent >= 50) {
    insights.push({
      id: 'top-group',
      tone: 'info',
      to: '/reports',
      title: `${top.name} is ${Math.round(top.percent)}% of spending`,
      detail: `${money(top.amount)} this month`,
    })
  }

  if (income > expense && expense > 0) {
    insights.push({
      id: 'saving',
      tone: 'success',
      to: '/reports',
      title: 'You are saving this month',
      detail: `${money(income - expense)} left from income so far`,
    })
  }

  return insights.slice(0, 3)
}
