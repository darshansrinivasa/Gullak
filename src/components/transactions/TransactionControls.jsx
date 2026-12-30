import { ChevronLeft, ChevronRight } from 'lucide-react'
import dayjs from 'dayjs'
import SearchField from '../ui/SearchField'
import { getShortTypeLabel } from '../../utils/transactionFilters'
import {
  TRANSACTION_PERIOD_PRESETS,
  stepPeriodMonth,
} from '../../utils/transactionPeriod'

const RANGES = TRANSACTION_PERIOD_PRESETS.filter((p) => p.value !== 'month')

/** The last 12 months as YYYY-MM, plus the selected one if it is outside them. */
function getMonthOptions(selected) {
  const now = dayjs()
  const months = Array.from({ length: 12 }, (_, i) =>
    now.startOf('month').subtract(i, 'month').format('YYYY-MM'),
  )
  if (selected && !months.includes(selected)) months.push(selected)
  return months.sort().reverse()
}

function PeriodPicker({ period, onChange }) {
  const isMonth = period.preset === 'month'
  const month = isMonth
    ? `${period.year}-${String(period.month).padStart(2, '0')}`
    : ''

  const handleSelect = (e) => {
    const { value } = e.target
    if (RANGES.some((r) => r.value === value)) {
      onChange({ ...period, preset: value })
      return
    }
    const [y, m] = value.split('-').map(Number)
    onChange({ preset: 'month', year: y, month: m })
  }

  const step = (delta, label, Icon) => (
    <button
      type='button'
      aria-label={label}
      onClick={() => onChange(stepPeriodMonth(period, delta))}
      className='flex h-10 w-9 shrink-0 items-center justify-center rounded text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
    >
      <Icon className='h-4 w-4' aria-hidden />
    </button>
  )

  return (
    <div className='kl-control flex items-center px-0.5'>
      {isMonth ? step(-1, 'Previous month', ChevronLeft) : null}
      <select
        aria-label='Period'
        value={isMonth ? month : period.preset}
        onChange={handleSelect}
        className='h-10 min-w-0 flex-1 cursor-pointer appearance-none rounded bg-transparent px-1 text-center text-sm font-semibold text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&_optgroup]:bg-surface-container [&_option]:bg-surface-container'
      >
        <optgroup label='Month'>
          {getMonthOptions(month).map((value) => (
            <option key={value} value={value}>
              {dayjs(`${value}-01`).format('MMM YYYY')}
            </option>
          ))}
        </optgroup>
        <optgroup label='Longer'>
          {RANGES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </optgroup>
      </select>
      {isMonth ? step(1, 'Next month', ChevronRight) : null}
    </div>
  )
}

export default function TransactionControls({
  period,
  onPeriodChange,
  search,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  types,
  accounts,
  accountFilter,
  onAccountFilterChange,
}) {
  return (
    <div className='mb-4 grid grid-cols-2 gap-2 md:mb-6 md:flex'>
      <PeriodPicker period={period} onChange={onPeriodChange} />
      <SearchField
        label='Search transactions'
        value={search}
        onChange={onSearchChange}
        className='max-md:order-1 md:max-w-64 md:flex-1'
      />
      <select
        aria-label='Type'
        value={typeFilter}
        onChange={(e) => onTypeFilterChange(e.target.value)}
        className='kl-control min-w-0 px-3 md:ml-auto'
      >
        <option value=''>All types</option>
        {types.map((type) => (
          <option key={type} value={type}>
            {getShortTypeLabel(type)}
          </option>
        ))}
      </select>
      <select
        aria-label='Account'
        value={accountFilter}
        onChange={(e) => onAccountFilterChange(e.target.value)}
        className='kl-control min-w-0 px-3 max-md:order-2 md:max-w-52'
      >
        <option value=''>All accounts</option>
        {accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.accountName}
          </option>
        ))}
      </select>
    </div>
  )
}
