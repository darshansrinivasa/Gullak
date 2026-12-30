/**
 * Preference keys — extensible registry for user & app settings.
 * Values are stored as strings in the database (JSON for complex types later).
 */

/** Per-user preferences (`user_preferences` table) */
export const USER_PREF_KEYS = {
  PREFERRED_CURRENCY: 'preferred_currency',
  AVATAR_COLOR: 'avatar_color',
  DEFAULT_LANDING_PAGE: 'default_landing_page',
  ALLOW_NEGATIVE_BALANCES: 'allow_negative_balances',
  SHOW_NEGATIVE_BALANCE_WARNING: 'show_negative_balance_warning',
  DEFAULT_TRANSACTION_DATE_TODAY: 'default_transaction_date_today',
  /** Account id, or '' for the first account */
  DEFAULT_ACCOUNT_ID: 'default_account_id',
  HIDE_BALANCES_ON_OPEN: 'hide_balances_on_open',
}

/** App-wide preferences (`app_settings` table) */
export const APP_PREF_KEYS = {}

/**
 * Reserved for future features — do not persist until implemented.
 * @type {readonly string[]}
 */
export const FUTURE_PREF_KEYS = [
  'app_pin_enabled',
  'app_pin_hash',
  'notifications_enabled',
  'maturity_reminders_enabled',
  'cloud_sync_enabled',
]
