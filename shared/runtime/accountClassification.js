/**
 * Account classification — groups account types for balances, dashboard, and UI.
 * Shared by data access, report utils, and UI.
 */

export const ACCOUNT_GROUPS = {
  LIQUID: 'liquid',
  INVESTMENT: 'investment',
  LIABILITY: 'liability',
}

export const LIQUID_ACCOUNT_TYPES = [
  'savings',
  'salary',
  'cash',
  'wallet',
  'upi',
  'other',
]

export const INVESTMENT_ACCOUNT_TYPES = [
  'mutual_fund',
  'stocks',
  'fd',
  'rd',
  'gold',
  'crypto',
  'retirement',
  'other_investment',
]

/** Retired from new-account UI; existing rows remain investment accounts */
export const LEGACY_INVESTMENT_ACCOUNT_TYPES = ['emergency_fund']

/** Analytics grouping — market vs safe holdings */
export const INVESTMENT_CATEGORIES = {
  MARKET: 'market',
  SAFE: 'safe',
}

export const INVESTMENT_TYPE_CATEGORY = {
  stocks: INVESTMENT_CATEGORIES.MARKET,
  mutual_fund: INVESTMENT_CATEGORIES.MARKET,
  crypto: INVESTMENT_CATEGORIES.MARKET,
  gold: INVESTMENT_CATEGORIES.MARKET,
  other_investment: INVESTMENT_CATEGORIES.MARKET,
  fd: INVESTMENT_CATEGORIES.SAFE,
  rd: INVESTMENT_CATEGORIES.SAFE,
  retirement: INVESTMENT_CATEGORIES.SAFE,
  emergency_fund: INVESTMENT_CATEGORIES.SAFE,
}

export function getInvestmentCategory(accountType) {
  return INVESTMENT_TYPE_CATEGORY[accountType] ?? INVESTMENT_CATEGORIES.MARKET
}

export const LIABILITY_ACCOUNT_TYPES = ['credit_card']

/**
 * Physical / pocket cash accounts (subset of liquid).
 * Used for cash deposit & withdrawal legs — not for investment funding.
 */
export const CASH_ACCOUNT_TYPES = ['cash', 'wallet', 'upi']

export const ACCOUNT_TYPES = [
  ...LIQUID_ACCOUNT_TYPES,
  ...INVESTMENT_ACCOUNT_TYPES,
  ...LIABILITY_ACCOUNT_TYPES,
]

export const ACCOUNT_GROUPS_META = {
  [ACCOUNT_GROUPS.LIQUID]: {
    label: 'Liquid',
    description: 'Cash available for spending and transfers',
  },
  [ACCOUNT_GROUPS.INVESTMENT]: {
    label: 'Investment',
    description: 'Long-term holdings tracked separately from cash',
  },
  [ACCOUNT_GROUPS.LIABILITY]: {
    label: 'Liability',
    description: 'Credit and debt accounts',
  },
}

const TYPE_TO_GROUP = Object.fromEntries([
  ...LIQUID_ACCOUNT_TYPES.map((t) => [t, ACCOUNT_GROUPS.LIQUID]),
  ...INVESTMENT_ACCOUNT_TYPES.map((t) => [t, ACCOUNT_GROUPS.INVESTMENT]),
  ...LIABILITY_ACCOUNT_TYPES.map((t) => [t, ACCOUNT_GROUPS.LIABILITY]),
])

TYPE_TO_GROUP.investment = ACCOUNT_GROUPS.INVESTMENT
TYPE_TO_GROUP.checking = ACCOUNT_GROUPS.LIQUID
TYPE_TO_GROUP.credit = ACCOUNT_GROUPS.LIABILITY
for (const legacy of LEGACY_INVESTMENT_ACCOUNT_TYPES) {
  TYPE_TO_GROUP[legacy] = ACCOUNT_GROUPS.INVESTMENT
}

export function getAccountGroup(accountType) {
  return TYPE_TO_GROUP[accountType] ?? ACCOUNT_GROUPS.LIQUID
}

export function isInvestmentAccountType(accountType) {
  return getAccountGroup(accountType) === ACCOUNT_GROUPS.INVESTMENT
}

export function isLiquidAccountType(accountType) {
  return getAccountGroup(accountType) === ACCOUNT_GROUPS.LIQUID
}

export function isLiabilityAccountType(accountType) {
  return getAccountGroup(accountType) === ACCOUNT_GROUPS.LIABILITY
}

/** Bank, cash, wallet, UPI, and credit — excludes investment holdings */
export function isOperationalAccountType(accountType) {
  const group = getAccountGroup(accountType)
  return group === ACCOUNT_GROUPS.LIQUID || group === ACCOUNT_GROUPS.LIABILITY
}

export function isOperationalAccount(account) {
  if (!account) return false
  if (account.isInvestmentAccount === true) return false
  if (account.investmentDetails) return false
  return isOperationalAccountType(account.accountType)
}

export function filterOperationalAccounts(accounts) {
  return (accounts ?? []).filter(isOperationalAccount)
}

export function isCashAccountType(accountType) {
  return CASH_ACCOUNT_TYPES.includes(accountType)
}

export function isCashAccount(account) {
  if (!account) return false
  if (!isOperationalAccount(account)) return false
  return isCashAccountType(account.accountType)
}

export function filterCashAccounts(accounts) {
  return (accounts ?? []).filter(isCashAccount)
}

export function isInvestmentAccount(account) {
  if (!account) return false
  if (account.isInvestmentAccount === true) return true
  if (account.investmentDetails) return true
  return isInvestmentAccountType(account.accountType)
}

export function filterInvestmentAccounts(accounts) {
  return (accounts ?? []).filter(isInvestmentAccount)
}

/** Bank-like operational accounts (savings, salary, etc.) — excludes cash, wallet, UPI, and credit */
export function isBankOperationalAccountType(accountType) {
  return (
    isOperationalAccountType(accountType) &&
    !isCashAccountType(accountType) &&
    !isLiabilityAccountType(accountType)
  )
}

export function isBankOperationalAccount(account) {
  if (!isOperationalAccount(account)) return false
  return isBankOperationalAccountType(account.accountType)
}

export function filterBankOperationalAccounts(accounts) {
  return (accounts ?? []).filter(isBankOperationalAccount)
}

/** Credit card liability accounts (operational, not investment holdings). */
export function filterCreditCardAccounts(accounts) {
  return (accounts ?? []).filter(
    (account) =>
      isOperationalAccount(account) && isLiabilityAccountType(account.accountType),
  )
}

/** @typedef {'manual_returns' | 'portfolio_analytics' | 'sip_tracking' | 'allocation_charts'} InvestmentFeatureKey */

/** Future investment features — registry only, not implemented */
export const INVESTMENT_FEATURE_FLAGS = {
  manual_returns: false,
  portfolio_analytics: false,
  sip_tracking: false,
  allocation_charts: false,
}
