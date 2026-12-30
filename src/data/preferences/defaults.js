import { USER_PREF_KEYS } from './keys.js'
import {
  AVATAR_COLORS,
  DEFAULT_COLOR_THEME_ID,
} from '../themes/palettes.js'

export { AVATAR_COLORS }

export const LANDING_PAGES = [
  { value: 'dashboard', label: 'Dashboard', path: '/' },
  { value: 'accounts', label: 'Accounts', path: '/accounts' },
  { value: 'transactions', label: 'Transactions', path: '/transactions' },
  { value: 'obligations', label: 'Obligations', path: '/obligations' },
  { value: 'investments', label: 'Investments', path: '/investments' },
  { value: 'budgets', label: 'Budgets', path: '/budgets' },
  { value: 'goals', label: 'Goals', path: '/goals' },
  { value: 'reports', label: 'Reports', path: '/reports' },
  { value: 'settings', label: 'Settings', path: '/settings' },
]

export const CURRENCIES = [
  { code: 'INR', label: 'Indian Rupee (₹)' },
  { code: 'USD', label: 'US Dollar ($)' },
  { code: 'EUR', label: 'Euro (€)' },
  { code: 'GBP', label: 'British Pound (£)' },
  { code: 'AUD', label: 'Australian Dollar (A$)' },
  { code: 'CAD', label: 'Canadian Dollar (C$)' },
  { code: 'SGD', label: 'Singapore Dollar (S$)' },
  { code: 'AED', label: 'UAE Dirham (د.إ)' },
]

/** Default values for new profiles */
export const DEFAULT_USER_PREFERENCES = {
  [USER_PREF_KEYS.PREFERRED_CURRENCY]: 'INR',
  [USER_PREF_KEYS.AVATAR_COLOR]: DEFAULT_COLOR_THEME_ID,
  [USER_PREF_KEYS.DEFAULT_LANDING_PAGE]: 'dashboard',
  [USER_PREF_KEYS.ALLOW_NEGATIVE_BALANCES]: 'true',
  [USER_PREF_KEYS.SHOW_NEGATIVE_BALANCE_WARNING]: 'true',
  [USER_PREF_KEYS.DEFAULT_TRANSACTION_DATE_TODAY]: 'true',
  [USER_PREF_KEYS.DEFAULT_ACCOUNT_ID]: '',
  [USER_PREF_KEYS.HIDE_BALANCES_ON_OPEN]: 'false',
}

/** App-wide preferences */
export const DEFAULT_APP_PREFERENCES = {}
