function escapeCsv(value) {
  const s = String(value ?? '')
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

function row(values) {
  return values.map(escapeCsv).join(',')
}

/**
 * Build a CSV export for the current report payload.
 */
export function buildReportCsv({ periodLabel = '', data, insights = [] } = {}) {
  const lines = []
  lines.push(row(['Report period', periodLabel]))
  lines.push('')

  const summary = data?.summary
  if (summary) {
    lines.push(row(['Financial summary']))
    lines.push(row(['Income', summary.income]))
    lines.push(row(['Expense', summary.expense]))
    lines.push(row(['Savings', summary.savings]))
    lines.push(row(['Savings rate %', summary.savingsRate]))
    lines.push('')
  }

  if (insights.length > 0) {
    lines.push(row(['Insights', 'Value', 'Detail']))
    for (const i of insights) {
      lines.push(row([i.title, i.value, i.detail ?? '']))
    }
    lines.push('')
  }

  const groups = data?.groupBreakdown ?? []
  if (groups.length > 0) {
    lines.push(row(['Group spending', 'Amount']))
    for (const g of groups) {
      lines.push(row([g.name ?? g.groupName, g.amount ?? g.total]))
    }
    lines.push('')
  }

  const categories = data?.categoryBreakdown ?? []
  if (categories.length > 0) {
    lines.push(row(['Category spending', 'Amount']))
    for (const c of categories) {
      lines.push(row([c.name ?? c.categoryName, c.amount ?? c.total]))
    }
    lines.push('')
  }

  const budget = data?.budgetAnalytics
  if (budget?.summary) {
    lines.push(row(['Budget analytics']))
    lines.push(row(['Budgeted', budget.summary.totalBudgeted]))
    lines.push(row(['Actual', budget.summary.totalSpent]))
    lines.push(row(['Usage %', budget.summary.usagePercent]))
    lines.push('')
  }

  const nw = data?.netWorth?.growth
  if (nw) {
    lines.push(row(['Net worth']))
    lines.push(row(['Start', nw.start?.netWorth]))
    lines.push(row(['End', nw.end?.netWorth]))
    lines.push(row(['Change', nw.change]))
    lines.push(row(['Change %', nw.changePercent]))
  }

  return lines.join('\n')
}

export function downloadCsv(filename, csv) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
