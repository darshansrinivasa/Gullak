import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

/** False when the two VITE_SUPABASE_* settings are missing. App.jsx then shows setup help. */
export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabasePublishableKey,
)

// createClient throws on an empty URL, which would leave a blank page.
export const supabase = createClient(
  supabaseUrl || 'http://localhost:54321',
  supabasePublishableKey || 'not-configured',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
)
