import dayjs from 'dayjs'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import ProgressBar from '../ui/ProgressBar'
import { budgetLevel } from '../../utils/budgetView'

const BARS = { over: 'bg-[#fb7185]', near: 'bg-[#fbbf24]', ok: 'bg-[#2dd4bf]' }

export function MonthStepper({ month, onChange, className = '' }) {
  const step = (delta, label, Icon) => (
    <button
      type='button'
      aria-label={label}
      onClick={() => onChange(month.add(delta, 'month'))}
      className='flex h-10 w-10 shrink-0 items-center justify-center rounded hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
    >
      <Icon className='h-4 w-4' aria-hidden />
    </button>
  )
  return (
    <div
      className={`flex h-11 items-center justify-between rounded border ${className}`}
    >
      {step(-1, 'Previous month', ChevronLeft)}
      <span
        aria-live='polite'
        className='min-w-20 text-center text-sm font-semibold'
      >
        {month.format('MMM YYYY')}
      </span>
      {step(1, 'Next month', ChevronRight)}
    </div>
  )
}

function paceText(month) {
  const now = dayjs()
  if (month.isAfter(now, 'month')) return 'Not started yet'
  if (month.isBefore(now, 'month')) return null
  const left = now.daysInMonth() - now.date()
  if (left === 0) return 'Last day of the month'
  return `${left} day${left === 1 ? '' : 's'} left`
}

export default function BudgetHero({ month, onMonthChange, summary, format }) {
  const spent = summary?.totalSpent ?? 0
  const limit = summary?.totalBudgeted ?? 0
  const left = limit - spent
  const pace = paceText(month)

  return (
    <section
      aria-label={`${month.format('MMMM')} budget`}
      className='kl-hero mb-4 p-5 sm:p-6 md:mb-6'
    >
      <div className='flex items-start justify-between gap-4'>
        <div className='min-w-0'>
          <h2 className='text-sm font-medium text-[#5eead4]'>
            {month.format('MMMM')} budget
          </h2>
          <p className='mt-1 text-4xl font-extrabold tracking-tight tabular-nums sm:text-[52px] sm:leading-[60px]'>
            {format(spent)}
          </p>
          <p className='kl-hero-muted mt-1.5 text-sm tabular-nums'>
            {limit > 0
              ? `Spent of ${format(limit)} total budget · ${format(Math.abs(left))} ${left < 0 ? 'over' : 'remaining'}`
              : 'No limits set for this month'}
            {limit > 0 && pace ? ` · ${pace}` : ''}
          </p>
        </div>
        <MonthStepper
          month={month}
          onChange={onMonthChange}
          className='border-[#26453f] bg-[#10181c]/50 max-md:hidden'
        />
      </div>
      {limit > 0 ? (
        <ProgressBar
          label='Total budget used'
          percent={(spent / limit) * 100}
          tone={BARS[budgetLevel({ spent, limit })]}
          track='bg-white/10'
          className='mt-4'
        />
      ) : null}
    </section>
  )
}
