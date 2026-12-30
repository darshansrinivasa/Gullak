import { supabase } from '../../lib/supabaseClient'

const PAGE_SIZE = 1000

/**
 * Read every row of one table for the resolved profile.
 * Throws on PostgREST or RLS errors. Never writes.
 *
 * @param {string} table
 * @param {string} columns
 * @param {string} profileId
 * @param {{ column: string, ascending?: boolean }} order
 */
export async function selectOwned(table, columns, profileId, order) {
  if (!profileId) {
    throw new Error('A resolved profile is required before reading finance data.')
  }

  const rows = []
  let from = 0

  for (;;) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .eq('user_id', profileId)
      .order(order.column, { ascending: order.ascending !== false })
      .range(from, from + PAGE_SIZE - 1)

    if (error) {
      throw new Error(`Could not load ${table}: ${error.message}`)
    }

    const page = data ?? []
    rows.push(...page)
    if (page.length < PAGE_SIZE) return rows
    from += PAGE_SIZE
  }
}
