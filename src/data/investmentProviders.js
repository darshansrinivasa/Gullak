/** Stock broker / demat platforms */
export const STOCK_PROVIDERS = [
  'Zerodha',
  'Groww',
  'Upstox',
  'Angel One',
  'ICICI Direct',
  'Other',
]

/** Generic platforms for MF, gold, crypto, etc. */
export const GENERIC_INVESTMENT_PROVIDERS = [
  'Groww',
  'Zerodha',
  'Coin',
  'Paytm Money',
  'Kuvera',
  'Other',
]

/**
 * Provider options for the investment form.
 * FD/RD use linked liquid (bank) accounts as providers.
 */
export function getProviderOptions(accountType, liquidAccounts = []) {
  if (accountType === 'stocks') {
    return STOCK_PROVIDERS.map((name) => ({ value: name, label: name }))
  }

  if (accountType === 'fd' || accountType === 'rd') {
    return liquidAccounts.map((account) => ({
      value: account.id,
      label: account.accountName,
      providerName: account.providerName,
    }))
  }

  return GENERIC_INVESTMENT_PROVIDERS.map((name) => ({
    value: name,
    label: name,
  }))
}

export function resolveProviderLabel(
  accountType,
  providerValue,
  liquidAccounts,
) {
  if (accountType === 'fd' || accountType === 'rd') {
    const bank = liquidAccounts.find((a) => a.id === providerValue)
    return bank?.accountName ?? providerValue
  }
  return providerValue
}
