import { supabase } from '../../lib/supabaseClient'

const PROFILE_COLUMNS =
  'id, name, supabase_user_id, monthly_income, starting_balance, created_at, last_active_at'

function mapProfile(row) {
  return {
    id: row.id,
    name: row.name,
    supabaseUserId: row.supabase_user_id,
    monthlyIncome: row.monthly_income,
    startingBalance: row.starting_balance,
    createdAt: row.created_at,
    lastActiveAt: row.last_active_at,
  }
}

/**
 * Read the finance profile linked to the signed-in Supabase user.
 * Selects explicit columns so password_hash is never requested.
 * Does not insert, update, or delete.
 *
 * @param {string} authUserId
 * @returns {Promise<{ id: string, name: string, supabaseUserId: string, monthlyIncome: number | null, startingBalance: number | null, createdAt: string, lastActiveAt: string } | null>}
 */
export async function fetchCloudProfile(authUserId) {
  const supabaseUserId = authUserId?.trim()
  if (!supabaseUserId) {
    throw new Error('Signed-in user id is missing.')
  }

  const { data, error } = await supabase
    .from('users')
    .select(PROFILE_COLUMNS)
    .eq('supabase_user_id', supabaseUserId)
    .maybeSingle()

  if (error) {
    throw new Error(error.message)
  }

  return data ? mapProfile(data) : null
}

/**
 * Create the profile, default categories, and first account in one database transaction.
 * Safe to retry: an account that already has a profile gets that profile back unchanged.
 */
export async function createCloudProfile({ name, account }) {
  const { startingBalance, ...accountFields } = account
  const { data, error } = await supabase.rpc('create_finance_profile', {
    payload: {
      name,
      account: { ...accountFields, currentBalance: startingBalance },
    },
  })
  if (error) throw new Error(error.message)
  return mapProfile(data)
}

export async function renameCloudProfile(profileId, name) {
  const { data, error } = await supabase
    .from('users')
    .update({ name })
    .eq('id', profileId)
    .select(PROFILE_COLUMNS)
    .single()
  if (error) throw new Error(error.message)
  return mapProfile(data)
}

/** Deletes the profile row. Every finance table cascades from it. */
export async function deleteCloudProfile(profileId) {
  const { data, error } = await supabase
    .from('users')
    .delete()
    .eq('id', profileId)
    .select('id')
  if (error) throw new Error(error.message)
  if (!data?.length) throw new Error('Profile was not found. Nothing was deleted.')
}
