import { useFormatCurrency } from '../../hooks/useFormatCurrency'
import { formatDate, formatPercent } from '../../utils/format'
import ProgressBar from '../ui/ProgressBar'
import ReportCard, { ReportEmpty } from './ReportCard'
import ReportStats from './ReportStats'

export default function GoalReport({ goals }) {
  const { formatCurrencyShort: format } = useFormatCurrency()
  const {
    summaries,
    completedGoals,
    archivedGoals,
    topByProgress,
    unlinkedInvestmentTotal,
  } = goals
  const sum = (key) => summaries.reduce((total, g) => total + g[key], 0)
  const ranked = [
    ...topByProgress,
    ...summaries.filter((g) => !topByProgress.includes(g)),
  ]
  const finished = [...completedGoals, ...archivedGoals]

  return (
    <div className='space-y-4 md:space-y-6'>
      <ReportStats
        items={[
          { label: 'Goals on the go', value: String(summaries.length) },
          { label: 'Finished', value: String(finished.length) },
          {
            label: 'Saved so far',
            value: format(sum('currentAmount')),
            detail: `of ${format(sum('targetAmount'))}`,
          },
          {
            label: 'Investments without a goal',
            value: format(unlinkedInvestmentTotal),
          },
        ]}
      />
      <ReportCard title='Progress'>
        {ranked.length === 0 ? (
          <ReportEmpty>No goals on the go.</ReportEmpty>
        ) : (
          <ul className='space-y-4'>
            {ranked.map((goal) => (
              <li key={goal.id}>
                <div className='mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 text-[13px] tabular-nums'>
                  <span className='font-medium text-on-surface'>
                    {goal.name}
                  </span>
                  <span className='text-on-surface-variant'>
                    {format(goal.currentAmount)} of {format(goal.targetAmount)} ·{' '}
                    {formatPercent(goal.progressPercent)}
                  </span>
                </div>
                <ProgressBar
                  label={`${goal.name} progress`}
                  percent={goal.progressPercent}
                />
              </li>
            ))}
          </ul>
        )}
      </ReportCard>
      {finished.length > 0 ? (
        <ReportCard title='Finished goals'>
          <ul className='-my-3 divide-y divide-outline-variant'>
            {finished.map((goal) => (
              <li
                key={goal.id}
                className='flex items-center justify-between gap-4 py-3'
              >
                <div className='min-w-0'>
                  <p className='truncate text-sm font-semibold text-on-surface'>
                    {goal.name}
                  </p>
                  <p className='text-xs text-on-surface-variant'>
                    {goal.completionDate
                      ? `Completed ${formatDate(goal.completionDate)}`
                      : 'Archived'}
                  </p>
                </div>
                <p className='shrink-0 text-sm font-semibold tabular-nums text-on-surface'>
                  {format(goal.finalProgressAmount ?? goal.currentAmount)}
                </p>
              </li>
            ))}
          </ul>
        </ReportCard>
      ) : null}
    </div>
  )
}
