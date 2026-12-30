/* eslint-disable react-refresh/only-export-components -- context exports Provider + hook + helper */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useCurrentUser } from './CurrentUserContext.jsx'
import { useDataRefresh } from './DataRefreshContext.jsx'
import {
  fetchUserPreferences,
  saveUserPreferences,
} from '../services/settingsApi.js'
import { DEFAULT_USER_PREFERENCES } from '../data/preferences/defaults.js'
import { resolveColorTheme } from '../data/themes/palettes.js'
import {
  applyColorTheme,
  resetColorTheme,
} from '../utils/applyColorTheme.js'

const SettingsContext = createContext(null)

function toBool(value) {
  return value === 'true' || value === true
}

/** Map raw string prefs → typed UI values */
export function mapUserPreferences(raw) {
  const merged = { ...DEFAULT_USER_PREFERENCES, ...raw }
  const theme = resolveColorTheme(merged.avatar_color)
  return {
    raw: merged,
    preferredCurrency: merged.preferred_currency,
    avatarColor: theme.id,
    defaultLandingPage: merged.default_landing_page,
    allowNegativeBalances: toBool(merged.allow_negative_balances),
    showNegativeBalanceWarning: toBool(merged.show_negative_balance_warning),
    defaultTransactionDateToday: toBool(merged.default_transaction_date_today),
    defaultAccountId: merged.default_account_id,
    hideBalancesOnOpen: toBool(merged.hide_balances_on_open),
  }
}

export function SettingsProvider({ children }) {
  const { currentUser, activeUserId } = useCurrentUser()
  const { notifyDataChanged } = useDataRefresh()
  const [preferences, setPreferences] = useState(null)
  const [loading, setLoading] = useState(true)

  const refreshPreferences = useCallback(async () => {
    if (!activeUserId) {
      setPreferences(null)
      return null
    }
    const raw = await fetchUserPreferences(activeUserId)
    const mapped = mapUserPreferences(raw)
    setPreferences(mapped)
    return mapped
  }, [activeUserId])

  useEffect(() => {
    let cancelled = false

    async function load() {
      if (!activeUserId) {
        setPreferences(null)
        setLoading(false)
        return
      }

      setLoading(true)
      try {
        const prefs = await fetchUserPreferences(activeUserId)
        if (cancelled) return
        setPreferences(mapUserPreferences(prefs))
      } catch (err) {
        console.error('Failed to load settings', err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [activeUserId])

  useEffect(() => {
    if (!activeUserId || !preferences?.avatarColor) {
      resetColorTheme()
      return
    }
    applyColorTheme(preferences.avatarColor)
  }, [activeUserId, preferences?.avatarColor])

  const updatePreferences = useCallback(
    async (partial) => {
      if (!activeUserId) return null
      const raw = await saveUserPreferences(activeUserId, partial)
      const mapped = mapUserPreferences(raw)
      setPreferences(mapped)
      notifyDataChanged()
      return mapped
    },
    [activeUserId, notifyDataChanged],
  )

  const value = useMemo(
    () => ({
      preferences,
      loading,
      currentUser,
      refreshPreferences,
      updatePreferences,
    }),
    [
      preferences,
      loading,
      currentUser,
      refreshPreferences,
      updatePreferences,
    ],
  )

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  )
}

export function useSettings() {
  const ctx = useContext(SettingsContext)
  if (!ctx) {
    throw new Error('useSettings must be used inside SettingsProvider')
  }
  return ctx
}
