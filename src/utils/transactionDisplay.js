import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  Car,
  CreditCard,
  GraduationCap,
  HeartPulse,
  House,
  Plane,
  Repeat,
  ShieldCheck,
  ShoppingBag,
  ShoppingBasket,
  TrendingUp,
  Utensils,
  Zap,
} from 'lucide-react'
import { isPairedBalanceTransactionType } from './accountMovement'
import { formatTransferLabel } from './accountDisplay'
import { getSignedAmountForAccount } from './transactionBalance'
import { getShortTypeLabel } from './transactionFilters'

const TYPE_ICONS = {
  income: ArrowDownLeft,
  transfer: ArrowLeftRight,
  withdrawal: Banknote,
  deposit: Banknote,
  credit_card_payment: CreditCard,
  investment: TrendingUp,
}

/** Category names are user-defined, so match on common words. */
const CATEGORY_ICONS = [
  [/grocer|vegetable|milk/i, ShoppingBasket],
  [/food|dining|restaurant|coffee|snack|swiggy|zomato/i, Utensils],
  [/fuel|petrol|car|transport|cab|bike|parking|metro/i, Car],
  [/rent|home|house|maintenance/i, House],
  [/electric|power|water|gas|internet|mobile|phone|utilit|bill/i, Zap],
  [/health|medic|doctor|hospital|gym/i, HeartPulse],
  [/shop|cloth|fashion/i, ShoppingBag],
  [/travel|trip|flight|hotel|vacation/i, Plane],
  [/subscri|ott|netflix/i, Repeat],
  [/school|education|course|book/i, GraduationCap],
  [/insur/i, ShieldCheck],
]

/** Category for income and expenses; the kind of movement for everything else. */
function getKind(t) {
  if (isPairedBalanceTransactionType(t.type)) return getShortTypeLabel(t.type)
  return t.category || getShortTypeLabel(t.type)
}

function getAccountText(t, accountNameById) {
  const from = accountNameById[t.sourceAccountId ?? t.accountId]
  const to = accountNameById[t.destinationAccountId ?? t.accountId]
  if (t.type === 'income') return to ?? '—'
  if (t.type === 'expense') return from ?? '—'
  return formatTransferLabel(from ?? '—', to ?? t.investmentName ?? '—')
}

/**
 * What to show for one transaction in a list.
 * @param {string} [viewAccountId] - when the list is for one account, money moved
 *   between accounts is signed from that account's side; otherwise it has no sign.
 */
export function describeTransaction(t, accountNameById, viewAccountId = '') {
  const kind = getKind(t)
  let sign = ''
  if (t.type === 'income') sign = '+'
  else if (t.type === 'expense') sign = '−'
  else if (viewAccountId) {
    const signed = getSignedAmountForAccount(t, viewAccountId)
    if (signed !== 0) sign = signed > 0 ? '+' : '−'
  }

  return {
    title: t.note?.trim() || t.investmentName || kind,
    kind,
    account: getAccountText(t, accountNameById),
    sign,
    isIncome: t.type === 'income',
    icon:
      TYPE_ICONS[t.type] ??
      CATEGORY_ICONS.find(([pattern]) => pattern.test(t.category ?? ''))?.[1] ??
      ArrowUpRight,
  }
}
