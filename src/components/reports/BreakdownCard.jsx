import { useFormatCurrency } from '../../hooks/useFormatCurrency'
import { formatPercent } from '../../utils/format'
import ProgressBar from '../ui/ProgressBar'
import ReportCard, { ReportEmpty } from './ReportCard'

/** Ranked bars showing how a total splits up. `items` are { label, amount }. */
export default function BreakdownCard({
  title,
  description,
  items,
  empty = 'No spending in this period.',
  className,
}) {
  const { formatCurrencyShort: format } = useFormatCurrency()
  const rows = items
    .filter((i) => i.amount > 0)
    .sort((a, b) => b.amount - a.amount)
  const total = rows.reduce((sum, i) => sum + i.amount, 0)

  return (
    <ReportCard
      title={title}
      description={description}
      value={rows.length ? format(total) : null}
      className={className}
    >
      {rows.length === 0 ? (
        <ReportEmpty>{empty}</ReportEmpty>
      ) : (
        <ul className='space-y-4'>
          {rows.map((row) => {
            const percent = (row.amount / total) * 100
            return (
              <li key={row.label}>
                <div className='mb-1.5 flex items-baseline justify-between gap-3 text-[13px]'>
                  <span className='min-w-0 truncate font-medium text-on-surface'>
                    {row.label}
                  </span>
                  <span className='shrink-0 tabular-nums text-on-surface'>
                    {format(row.amount)}
                    <span className='text-on-surface-variant'>
                      {' '}
                      · {formatPercent(percent)}
                    </span>
                  </span>
                </div>
                {/* Longest bar fills the row, so small shares stay comparable. */}
                <ProgressBar
                  label={`${row.label} share`}
                  percent={(row.amount / rows[0].amount) * 100}
                  tone='bg-secondary'
                />
              </li>
            )
          })}
        </ul>
      )}
    </ReportCard>
  )
}
