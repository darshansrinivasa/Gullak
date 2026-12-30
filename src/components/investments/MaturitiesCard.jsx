import { formatDate } from '../../utils/format'
import DashboardCard from '../dashboard/DashboardCard'

function daysText(days) {
  if (days === 1) return 'tomorrow'
  return `in ${days} days`
}

/** Deposits that need an action come first, then the ones still to come. */
export default function MaturitiesCard({
  eligible,
  matured,
  upcoming,
  format,
  onMarkMatured,
  onSettle,
  className = '',
}) {
  const rows = [
    ...matured.map((row) => ({
      row,
      detail: 'Matured, waiting to be paid out',
      action: { label: 'Move to account', run: () => onSettle(row.id) },
    })),
    ...eligible.map((row) => ({
      row,
      detail: `Reached maturity ${formatDate(row.maturityDate)}`,
      action: { label: 'Mark matured', run: () => onMarkMatured(row.id) },
    })),
    ...upcoming.map((row) => ({
      row,
      detail: `Matures ${formatDate(row.maturityDate)}`,
      soon: row.daysRemaining <= 30 ? daysText(row.daysRemaining) : null,
    })),
  ]

  return (
    <DashboardCard title='Upcoming maturities' className={className}>
      <ul className='-my-3'>
        {rows.map(({ row, detail, soon, action }) => (
          <li
            key={row.id}
            className='flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-outline-variant py-3 last:border-0'
          >
            <div className='min-w-0 flex-1'>
              <p className='truncate text-sm font-semibold text-on-surface'>
                {row.investmentName}
              </p>
              <p className='mt-0.5 text-xs text-on-surface-variant'>
                {detail}
                {soon ? <span className='text-warning'> · {soon}</span> : null}
              </p>
            </div>
            <p className='text-sm font-semibold tabular-nums text-on-surface'>
              {format(row.amount)}
            </p>
            {action ? (
              <button
                type='button'
                onClick={action.run}
                aria-label={`${action.label}: ${row.investmentName}`}
                className='h-10 w-full rounded-full border border-outline px-4 text-[13px] font-medium text-on-surface transition-colors hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
              >
                {action.label}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </DashboardCard>
  )
}
