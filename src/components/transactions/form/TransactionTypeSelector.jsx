import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  CreditCard,
  Landmark,
} from 'lucide-react'
import { IMPLEMENTED_TRANSACTION_TYPES } from '../../../data/transactionTypes'

const TYPE_BY_VALUE = Object.fromEntries(
  IMPLEMENTED_TRANSACTION_TYPES.map((t) => [t.value, t]),
)

/** Row 1: primary money flow · Row 2: internal movement */
const TYPE_ORDER = [
  'income',
  'expense',
  'transfer',
  'withdrawal',
  'deposit',
  'credit_card_payment',
]

const TYPE_META = {
  income: {
    displayLabel: 'Income',
    icon: ArrowDownLeft,
    tone: 'border-success/30 hover:border-success/40 hover:bg-success/10',
    active: 'border-success bg-success/10 ring-2 ring-success/30',
    iconTone: 'text-success',
  },
  expense: {
    displayLabel: 'Expense',
    icon: ArrowUpRight,
    tone: 'border-error/30 hover:border-error/40 hover:bg-error-container/60',
    active: 'border-error bg-error-container ring-2 ring-error/30',
    iconTone: 'text-error',
  },
  transfer: {
    displayLabel: 'Transfer',
    icon: ArrowLeftRight,
    tone: 'border-secondary/30 hover:border-secondary/40 hover:bg-secondary/10',
    active: 'border-secondary bg-secondary/10 ring-2 ring-secondary/30',
    iconTone: 'text-secondary',
  },
  withdrawal: {
    displayLabel: 'Cash Withdrawal',
    icon: Banknote,
    tone: 'border-warning/30 hover:border-warning/40 hover:bg-warning/10',
    active: 'border-warning bg-warning/10 ring-2 ring-warning/30',
    iconTone: 'text-warning',
  },
  deposit: {
    displayLabel: 'Cash Deposit',
    icon: Landmark,
    tone: 'border-success/30 hover:border-success/40 hover:bg-success/10',
    active: 'border-success bg-success/10 ring-2 ring-success/30',
    iconTone: 'text-success',
  },
  credit_card_payment: {
    displayLabel: 'Pay Credit Card',
    icon: CreditCard,
    tone: 'border-secondary/20 hover:border-secondary/40 hover:bg-secondary/10',
    active: 'border-secondary bg-secondary/10 ring-2 ring-secondary/30',
    iconTone: 'text-secondary',
  },
}

function TypeCard({ typeValue, value, onSelect }) {
  const t = TYPE_BY_VALUE[typeValue]
  if (!t) return null

  const meta = TYPE_META[t.value] ?? TYPE_META.transfer
  const Icon = meta.icon
  const selected = value === t.value
  const label = meta.displayLabel ?? t.label.replace(/ \(.*\)/, '')

  return (
    <button
      type='button'
      role='radio'
      aria-checked={selected}
      onClick={() => onSelect(t.value)}
      className={`flex min-h-12 min-w-0 items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:px-3 ${
        selected ? meta.active : `bg-surface ${meta.tone}`
      }`}
    >
      <Icon className={`h-4 w-4 shrink-0 ${meta.iconTone}`} aria-hidden />
      <span className='min-w-0 text-xs font-semibold text-on-surface sm:text-sm'>
        {label}
      </span>
    </button>
  )
}

export default function TransactionTypeSelector({ value, onChange, error }) {
  const handleSelect = (typeValue) => {
    onChange({ target: { name: 'type', value: typeValue } })
  }

  return (
    <div className='mb-6'>
      <div
        className='grid grid-cols-3 gap-2'
        role='radiogroup'
        aria-label='Transaction type'
      >
        {TYPE_ORDER.map((typeValue) => (
          <TypeCard
            key={typeValue}
            typeValue={typeValue}
            value={value}
            onSelect={handleSelect}
          />
        ))}
      </div>

      {error && <p className='mt-3 text-center text-xs text-error'>{error}</p>}
    </div>
  )
}
