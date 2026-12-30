import ProgressBar from '../ui/ProgressBar'
import { budgetLevel } from '../../utils/budgetView'

const STYLES = {
  over: {
    card: 'border-error/50!',
    pill: 'bg-error-container text-on-error-container',
    text: 'text-error',
    bar: 'bg-error',
  },
  near: {
    card: '',
    pill: 'bg-warning/15 text-warning',
    text: 'text-warning',
    bar: 'bg-warning',
  },
  ok: {
    card: '',
    pill: 'bg-surface-container text-on-surface-variant',
    text: 'text-on-surface-variant',
    bar: 'bg-primary',
  },
}

/** One category's budget. Selecting it opens the edit form. */
export default function BudgetCard({ row, format, onSelect }) {
  const style =
    STYLES[
      budgetLevel({
        spent: row.actual,
        limit: row.budgeted,
        warnAt: row.warningThreshold,
        warningsOn: row.thresholdEnabled,
      })
    ]
  const percent = Math.round(row.usagePercent)

  return (
    <button
      type='button'
      onClick={onSelect}
      className={`kl-card w-full min-w-0 text-left transition-colors duration-150 hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:p-6 ${style.card}`}
    >
      <span className='flex items-center justify-between gap-3'>
        <span className='min-w-0 truncate text-[17px] font-bold tracking-tight text-on-surface'>
          {row.categoryName}
        </span>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${style.pill}`}
        >
          {percent}%
        </span>
      </span>
      <span className='mt-2 flex flex-wrap items-baseline justify-between gap-x-3'>
        <span className='tabular-nums'>
          <span className='text-xl font-bold tracking-tight text-on-surface sm:text-[26px] sm:leading-8'>
            {format(row.actual)}
          </span>{' '}
          <span className='text-sm text-on-surface-variant'>
            / {format(row.budgeted)}
          </span>
        </span>
        <span className={`text-xs tabular-nums ${style.text}`}>
          {format(Math.abs(row.remaining))} {row.remaining < 0 ? 'over' : 'left'}
        </span>
      </span>
      <ProgressBar
        label={`${row.categoryName} used`}
        percent={row.usagePercent}
        tone={style.bar}
        className='mt-3'
      />
    </button>
  )
}
