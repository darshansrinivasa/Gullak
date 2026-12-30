import dayjs from 'dayjs'
import { CURRENCIES } from '../data/preferences/defaults.js'

const VALID_CURRENCIES = new Set(CURRENCIES.map((c) => c.code))

const CURRENCY_LOCALES = {
  INR: 'en-IN',
  USD: 'en-US',
  EUR: 'en-US',
  GBP: 'en-GB',
  AUD: 'en-AU',
  CAD: 'en-CA',
  SGD: 'en-SG',
  AED: 'en-AE',
}

function resolveCurrency(currency) {
  const code = String(currency || 'INR').toUpperCase()
  return VALID_CURRENCIES.has(code) ? code : 'INR'
}

/** Format amount with currency symbol/locale (no conversion of stored value). */
export function formatCurrencyAmount(amount, currency = 'INR') {
  const code = resolveCurrency(currency)
  const locale = CURRENCY_LOCALES[code] ?? 'en-IN'
  const value = Number(amount) || 0
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

/** Whole-number currency for summaries, where paise would be noise. */
export function formatCurrencyWhole(amount, currency = 'INR') {
  const code = resolveCurrency(currency)
  // `|| 0` also turns -0 into 0, which would otherwise print as "-₹0".
  const value = Math.round(Number(amount) || 0) || 0
  return new Intl.NumberFormat(CURRENCY_LOCALES[code] ?? 'en-IN', {
    style: 'currency',
    currency: code,
    maximumFractionDigits: 0,
  }).format(value)
}

/** Currency without ".00", but keeping paise when there are some. */
export function formatCurrencyShort(amount, currency = 'INR') {
  const value = Math.round((Number(amount) || 0) * 100) / 100
  return Number.isInteger(value)
    ? formatCurrencyWhole(value, currency)
    : formatCurrencyAmount(value, currency)
}

/** Signed currency change (e.g. +$1,000.00) */
export function formatBalanceChangeAmount(amount, currency = 'INR') {
  const value = Number(amount) || 0
  const formatted = formatCurrencyAmount(Math.abs(value), currency)
  if (value > 0) return `+${formatted}`
  if (value < 0) return `-${formatted}`
  return formatted
}

/** Compact currency for chart axes and tight spaces (no conversion). */
export function formatCurrencyCompact(
  amount,
  currency = 'INR',
  maximumFractionDigits = 1,
) {
  const code = resolveCurrency(currency)
  const locale = CURRENCY_LOCALES[code] ?? 'en-IN'
  const value = Number(amount) || 0
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
    notation: 'compact',
    compactDisplay: 'short',
    maximumFractionDigits,
  }).format(value)
}

/** Format date for display in tables */
export function formatDate(date) {
  return dayjs(date).format('DD MMM YYYY')
}

/** Format percentage (e.g. savings rate) */
export function formatPercent(value) {
  const num = Number(value) || 0
  return `${num.toFixed(1)}%`
}

/** Format gain/loss percentage with 2 decimal places */
export function formatGainPercent(value) {
  const num = Number(value) || 0
  const sign = num > 0 ? '+' : ''
  return `${sign}${num.toFixed(2)}%`
}
