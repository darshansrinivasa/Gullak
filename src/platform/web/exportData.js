import { resolveSessionProfile } from './financeReads.js'
import { selectOwned } from './selectOwned.js'

/** Table → unique column. A unique sort keeps pages from skipping or repeating rows. */
export const EXPORT_TABLES = {
  category_groups: 'id',
  categories: 'id',
  financial_goals: 'id',
  accounts: 'id',
  goal_account_allocations: 'id',
  investment_details: 'account_id',
  transactions: 'id',
  budgets: 'id',
  user_preferences: 'setting_key',
  obligations: 'id',
  net_worth_history: 'id',
  account_reconciliation: 'id',
}

/** Read every finance table fresh from the database. Any failed table fails the whole export. */
export async function buildDataExport() {
  const profile = await resolveSessionProfile()
  const names = Object.keys(EXPORT_TABLES)
  const rows = await Promise.all(
    names.map((table) =>
      selectOwned(table, '*', profile.id, { column: EXPORT_TABLES[table] }),
    ),
  )

  return {
    format: 'gullak-export',
    version: 1,
    exportedAt: new Date().toISOString(),
    profile,
    tables: Object.fromEntries(names.map((name, i) => [name, rows[i]])),
  }
}
