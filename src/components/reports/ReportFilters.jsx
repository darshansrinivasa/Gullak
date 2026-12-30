import dayjs from 'dayjs'
import { DATE_RANGE_PRESETS, applyMonthYear } from '../../utils/reportFilters'

const RANGES = DATE_RANGE_PRESETS.filter((p) => p.value !== 'custom')

/** The last 12 months as YYYY-MM, plus the selected one if it is outside them. */
function getMonthOptions(selected) {
  const now = dayjs().startOf('month')
  const months = Array.from({ length: 12 }, (_, i) =>
    now.subtract(i, 'month').format('YYYY-MM'),
  )
  if (selected && !months.includes(selected)) months.push(selected)
  return months.sort().reverse()
}

export default function ReportFilters({ filters, onChange, accounts }) {
  const isCustom = filters.preset === 'custom'
  const month =
    isCustom && filters.month && filters.year
      ? `${filters.year}-${String(filters.month).padStart(2, '0')}`
      : ''

  const handlePeriod = (value) => {
    if (value === 'custom') {
      onChange({ ...filters, preset: value, month: undefined, year: undefined })
    } else if (RANGES.some((r) => r.value === value)) {
      onChange({ ...filters, preset: value })
    } else {
      const [y, m] = value.split('-').map(Number)
      onChange({ ...filters, ...applyMonthYear(m, y) })
    }
  }

  const dateInput = (key, label, limits) => (
    <label className='flex min-w-0 items-center gap-2 text-[13px] text-on-surface-variant'>
      {label}
      <input
        type='date'
        value={filters[key] ?? ''}
        {...limits}
        onChange={(e) => {
          if (e.target.value) onChange({ ...filters, [key]: e.target.value })
        }}
        className='kl-control min-w-0 flex-1 px-3'
      />
    </label>
  )

  return (
    <div className='grid grid-cols-2 gap-2 lg:flex'>
      <select
        aria-label='Period'
        value={month || filters.preset}
        onChange={(e) => handlePeriod(e.target.value)}
        className='kl-control min-w-0 px-3 max-lg:col-span-2'
      >
        <optgroup label='Range'>
          {RANGES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
          <option value='custom'>Choose dates…</option>
        </optgroup>
        <optgroup label='Month'>
          {getMonthOptions(month).map((value) => (
            <option key={value} value={value}>
              {dayjs(`${value}-01`).format('MMMM YYYY')}
            </option>
          ))}
        </optgroup>
      </select>
      <select
        aria-label='Account'
        value={filters.accountId ?? ''}
        onChange={(e) => onChange({ ...filters, accountId: e.target.value })}
        className='kl-control min-w-0 px-3 lg:max-w-52'
      >
        <option value=''>All accounts</option>
        {accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.accountName}
          </option>
        ))}
      </select>
      <select
        aria-label='Type'
        value={filters.transactionType ?? ''}
        onChange={(e) =>
          onChange({ ...filters, transactionType: e.target.value })
        }
        className='kl-control min-w-0 px-3'
      >
        <option value=''>All types</option>
        <option value='income'>Income</option>
        <option value='expense'>Expense</option>
      </select>
      {isCustom && !month ? (
        <div className='col-span-2 grid gap-2 min-[420px]:grid-cols-2 lg:flex'>
          {dateInput('startDate', 'From', { max: filters.endDate })}
          {dateInput('endDate', 'To', { min: filters.startDate })}
        </div>
      ) : null}
    </div>
  )
}
