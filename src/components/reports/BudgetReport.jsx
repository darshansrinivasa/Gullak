import dayjs from 'dayjs'
import { useFormatCurrency } from '../../hooks/useFormatCurrency'
import { budgetLevel } from '../../utils/budgetView'
import ProgressBar from '../ui/ProgressBar'
import ReportCard from './ReportCard'
import ReportStats from './ReportStats'

const BARS = { over: 'bg-error', near: 'bg-warning', ok: 'bg-primary' }

export default function BudgetReport({ budget }) {
  const { formatCurrencyShort: format } = useFormatCurrency()
  const { summary, budgetVsActual, month, year } = budget
  const spent = summary?.totalSpent ?? 0
  const limit = summary?.totalBudgeted ?? 0
  const left = limit - spent
  const over = budgetVsActual.filter((r) => r.actual > r.budgeted)
  const monthLabel = dayjs(new Date(year, month - 1, 1)).format('MMMM YYYY')

  return (
    <div className='space-y-4 md:space-y-6'>
      <ReportStats
        items={[
          { label: 'Budgeted', value: format(limit), detail: monthLabel },
          {
            label: 'Spent',
            value: format(spent),
            detail: `${Math.round(summary?.usagePercent ?? 0)}% of the budget`,
          },
          {
            label: left < 0 ? 'Over budget by' : 'Left to spend',
            value: format(Math.abs(left)),
            tone: left < 0 ? 'text-error' : undefined,
          },
          {
            label: 'Categories over',
            value: `${over.length} of ${budgetVsActual.length}`,
            tone: over.length ? 'text-error' : undefined,
          },
        ]}
      />
      <ReportCard
        title='Budget and spending'
        description={`Budgets are monthly, so this covers ${monthLabel} only.`}
      >
        <ul className='space-y-4'>
          {[...budgetVsActual]
            .sort((a, b) => b.usagePercent - a.usagePercent)
            .map((row) => {
              const gap = row.budgeted - row.actual
              return (
                <li key={row.categoryName}>
                  <div className='mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 text-[13px] tabular-nums'>
                    <span className='font-medium text-on-surface'>
                      {row.categoryName}
                    </span>
                    <span className='text-on-surface-variant'>
                      {format(row.actual)} of {format(row.budgeted)} ·{' '}
                      <span className={gap < 0 ? 'text-error' : ''}>
                        {format(Math.abs(gap))} {gap < 0 ? 'over' : 'left'}
                      </span>
                    </span>
                  </div>
                  <ProgressBar
                    label={`${row.categoryName} used`}
                    percent={row.usagePercent}
                    tone={
                      BARS[
                        budgetLevel({
                          spent: row.actual,
                          limit: row.budgeted,
                          warnAt: row.warningThreshold,
                          warningsOn: row.thresholdEnabled,
                        })
                      ]
                    }
                  />
                </li>
              )
            })}
        </ul>
      </ReportCard>
    </div>
  )
}
