import { CreditCard, Landmark, Smartphone, Wallet, Banknote } from 'lucide-react'
import IconTile from '../ui/IconTile'
import { getAccountTypeLabel } from '../../data/accountTypes'
import {
  getAvailableCredit,
  getCreditLimit,
  getOutstanding,
  getUtilization,
  isCreditCardAccount,
} from '../../utils/creditCard'
import { formatPercent } from '../../utils/format'

const ICONS = {
  savings: Landmark,
  salary: Landmark,
  cash: Banknote,
  wallet: Wallet,
  upi: Smartphone,
  credit_card: CreditCard,
}

/** One account. Selecting it opens the details, where every action lives. */
export default function AccountTile({ account, format, onSelect }) {
  const isCard = isCreditCardAccount(account)
  const limit = isCard ? getCreditLimit(account) : null
  const used = isCard ? getUtilization(account) : null
  const available = isCard ? getAvailableCredit(account) : null

  let bar = 'bg-primary'
  if (used > 1) bar = 'bg-error'
  else if (used >= 0.8) bar = 'bg-warning'

  // A card in credit (overpaid) has a positive balance and nothing outstanding.
  const inCredit = isCard && account.currentBalance > 0
  const amount =
    isCard && !inCredit ? getOutstanding(account) : account.currentBalance

  let amountNote = null
  if (inCredit) amountNote = 'in credit'
  else if (limit) amountNote = `of ${format(limit)} limit`
  else if (isCard) amountNote = 'outstanding'

  return (
    <button
      type='button'
      onClick={onSelect}
      className='kl-card w-full min-w-0 text-left transition-colors duration-150 hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary max-sm:p-4 sm:p-6'
    >
      <span className='flex items-center gap-4'>
        <IconTile
          icon={ICONS[account.accountType] ?? Wallet}
          className='bg-surface-container text-primary'
        />
        <span className='min-w-0 flex-1'>
          <span className='block truncate text-sm font-semibold text-on-surface'>
            {account.accountName}
          </span>
          <span className='mt-0.5 block truncate text-xs text-on-surface-variant'>
            {[account.providerName, getAccountTypeLabel(account.accountType)]
              .filter(Boolean)
              .join(' · ')}
          </span>
          {!account.includeInTotal ? (
            <span className='mt-0.5 block text-xs text-warning'>
              Not in net worth
            </span>
          ) : null}
        </span>
        <span className='shrink-0 text-right'>
          <span className='block text-lg font-bold tracking-tight text-on-surface tabular-nums sm:text-2xl'>
            {format(amount)}
          </span>
          {amountNote ? (
            <span className='block text-xs text-on-surface-variant tabular-nums'>
              {amountNote}
            </span>
          ) : null}
        </span>
      </span>

      {used != null ? (
        <span className='mt-4 block'>
          <span className='block h-1.5 overflow-hidden rounded-full bg-surface-container-high'>
            <span
              className={`block h-full rounded-full ${bar}`}
              style={{ width: `${Math.min(100, used * 100)}%` }}
            />
          </span>
          <span className='mt-2 flex justify-between gap-3 text-xs text-on-surface-variant tabular-nums'>
            <span>{formatPercent(used * 100)} used</span>
            <span className={available < 0 ? 'text-error' : undefined}>
              {available < 0
                ? `${format(-available)} over limit`
                : `${format(available)} available`}
            </span>
          </span>
        </span>
      ) : null}
    </button>
  )
}
