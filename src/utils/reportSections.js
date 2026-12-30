// `aliases` keeps older ?section= links working.
export const REPORT_SECTIONS = [
  { key: 'summary', label: 'Financial summary' },
  { key: 'insights', label: 'Insights' },
  { key: 'income-expense', label: 'Income vs expense', aliases: ['trends'] },
  {
    key: 'category-spending',
    label: 'Category spending',
    aliases: ['group-spending'],
  },
  { key: 'net-worth', label: 'Net worth growth' },
  { key: 'budget', label: 'Budgets', aliases: ['budget-analytics'] },
  {
    key: 'investment',
    label: 'Investments',
    aliases: ['investments', 'rd-progress', 'maturity'],
  },
  { key: 'goals', label: 'Goals' },
  { key: 'credit-card', label: 'Credit cards', aliases: ['credit-cards'] },
  {
    key: 'account',
    label: 'Accounts',
    aliases: ['account-analytics', 'reconciliation'],
  },
]

export function sectionKeyFromUrlParam(param) {
  const name = (param ?? '').replace(/^report-/, '')
  return (
    REPORT_SECTIONS.find((s) => s.key === name || s.aliases?.includes(name))
      ?.key ?? null
  )
}
