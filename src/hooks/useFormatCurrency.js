import { useMemo } from 'react'
import { useSettings } from '../context/SettingsContext.jsx'
import {
  formatCurrencyAmount,
  formatBalanceChangeAmount,
  formatCurrencyCompact,
  formatCurrencyShort,
  formatCurrencyWhole,
} from '../utils/format'

/**
 * Preference-aware currency formatters (display only — no conversion).
 * Falls back to INR while preferences are loading or missing.
 */
export function useFormatCurrency() {
  const { preferences } = useSettings()
  const currency = preferences?.preferredCurrency ?? 'INR'

  return useMemo(
    () => ({
      currency,
      formatCurrency: (amount) => formatCurrencyAmount(amount, currency),
      formatCurrencyShort: (amount) => formatCurrencyShort(amount, currency),
      formatBalanceChange: (amount) =>
        formatBalanceChangeAmount(amount, currency),
      formatCurrencyCompact: (amount) =>
        formatCurrencyCompact(amount, currency),
      formatCurrencyWhole: (amount) => formatCurrencyWhole(amount, currency),
      // Two decimals, e.g. ₹4.56L, for headline amounts in small spaces.
      formatCurrencyBrief: (amount) =>
        formatCurrencyCompact(amount, currency, 2),
    }),
    [currency],
  )
}
