import {
  CreditCard,
  House,
  Landmark,
  Repeat,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react'
import dayjs from 'dayjs'
import IconTile from '../ui/IconTile'
import {
  daysUntilDue,
  dueText,
  obligationTypeLabel,
} from '../../utils/obligations'

const ICONS = {
  rent: House,
  insurance: ShieldCheck,
  emi: Landmark,
  sip: TrendingUp,
  rd_contribution: TrendingUp,
  credit_card_payment: CreditCard,
}

const TONES = {
  overdue: 'bg-error-container text-on-error-container',
  soon: 'bg-warning/15 text-warning',
  later: 'bg-surface-container text-on-surface-variant',
}

export default function ObligationRow({ obligation, format, onEdit, onPaid }) {
  const { name, amount, dueDate, frequency, isActive } = obligation
  const days = daysUntilDue(obligation)
  let tone = TONES.later
  if (isActive && days < 0) tone = TONES.overdue
  else if (isActive && days <= 7) tone = TONES.soon

  return (
    <li className='flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-outline-variant py-3 last:border-0 last:pb-0 sm:flex-nowrap sm:gap-x-4'>
      <button
        type='button'
        onClick={onEdit}
        aria-label={`Edit ${name}`}
        className='flex min-w-0 items-center gap-4 rounded text-left hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary max-sm:w-full sm:flex-1'
      >
        <IconTile icon={ICONS[frequency] ?? Repeat} className={tone} />
        <span className='min-w-0 flex-1'>
          <span className='block truncate text-sm font-semibold text-on-surface'>
            {name}
          </span>
          <span className='mt-0.5 block text-xs text-on-surface-variant'>
            {obligationTypeLabel(frequency)}
            {isActive ? ` · Due ${dayjs(dueDate).format('D MMM YYYY')}` : ''}
          </span>
        </span>
        <span className='text-sm font-semibold tabular-nums text-on-surface sm:hidden'>
          {format(amount)}
        </span>
      </button>
      {isActive ? (
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${tone}`}
        >
          {dueText(days)}
        </span>
      ) : null}
      <span className='w-24 shrink-0 text-right text-sm font-semibold tabular-nums text-on-surface max-sm:hidden lg:w-32'>
        {format(amount)}
      </span>
      {isActive ? (
        <button
          type='button'
          onClick={onPaid}
          aria-label={`Mark ${name} paid`}
          className='h-11 shrink-0 rounded-full border border-outline px-4 text-[13px] font-medium text-on-surface transition-colors hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary max-sm:ml-auto sm:h-9'
        >
          Mark paid
        </button>
      ) : null}
    </li>
  )
}
