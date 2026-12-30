import { getOutstanding, isCreditCardAccount } from './creditCard'
import { getAccountTypeLabel } from '../data/accountTypes'

export const ACCOUNT_SORT_OPTIONS = [
  { value: '', label: 'Default order' },
  { value: 'balance_desc', label: 'Balance (high → low)' },
  { value: 'recent', label: 'Recently added' },
  { value: 'name', label: 'Name (A–Z)' },
]

const ACCOUNT_SECTIONS = [
  { key: 'bank', label: 'Bank accounts', types: ['savings', 'salary'] },
  { key: 'cash', label: 'Cash', types: ['cash'] },
  { key: 'wallet', label: 'Wallets and UPI', types: ['wallet', 'upi'] },
  { key: 'other', label: 'Other', types: ['other'] },
  { key: 'card', label: 'Credit cards', types: ['credit_card'] },
]

export function filterAccounts(accounts = [], query) {
  const q = String(query ?? '')
    .trim()
    .toLowerCase()
  if (!q) return accounts
  return accounts.filter((a) =>
    [a.accountName, a.providerName, getAccountTypeLabel(a.accountType)].some(
      (v) => v && String(v).toLowerCase().includes(q),
    ),
  )
}

function balanceValue(account) {
  return isCreditCardAccount(account)
    ? getOutstanding(account)
    : Number(account.currentBalance) || 0
}

export function sortAccounts(accounts = [], sortKey) {
  if (!sortKey) return accounts
  const list = [...accounts]
  switch (sortKey) {
    case 'balance_desc':
      return list.sort((a, b) => balanceValue(b) - balanceValue(a))
    case 'recent':
      return list.sort((a, b) =>
        String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')),
      )
    case 'name':
      return list.sort((a, b) =>
        String(a.accountName ?? '').localeCompare(String(b.accountName ?? '')),
      )
    default:
      return list
  }
}

function sectionKeyFor(account) {
  return (
    ACCOUNT_SECTIONS.find((s) => s.types.includes(account.accountType))?.key ??
    'other'
  )
}

/**
 * Accounts split into the sections shown on the Accounts page, leaving out empty
 * ones. `total` is the balance held, or the amount owed for credit cards.
 */
export function getAccountSections(accounts = []) {
  return ACCOUNT_SECTIONS.map(({ key, label }) => {
    const rows = accounts.filter((a) => sectionKeyFor(a) === key)
    return {
      key,
      label,
      accounts: rows,
      total: rows.reduce((sum, a) => sum + balanceValue(a), 0),
    }
  }).filter((section) => section.accounts.length > 0)
}
