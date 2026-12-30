import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import DashboardCard, { CardEmpty } from './DashboardCard'
import ChartTip from './ChartTip'
import { CHART_COLORS } from '../charts/theme'
import { formatPercent } from '../../utils/format'

export default function SpendingCard({ rows, total, monthLabel, money, className }) {
  return (
    <DashboardCard
      title='Spending'
      className={className}
      aside={
        <span className='text-xs text-on-surface-variant'>{monthLabel}</span>
      }
    >
      {rows.length === 0 ? (
        <CardEmpty to='/transactions?new=expense' action='Add an expense'>
          No spending recorded this month.
        </CardEmpty>
      ) : (
        <div className='flex flex-1 flex-col items-center gap-6 sm:flex-row'>
          <div className='relative h-40 w-40 shrink-0'>
            <ResponsiveContainer width='100%' height='100%'>
              <PieChart>
                <Pie
                  data={rows}
                  dataKey='amount'
                  nameKey='name'
                  innerRadius='78%'
                  outerRadius='100%'
                  startAngle={90}
                  endAngle={-270}
                  paddingAngle={rows.length > 1 ? 1.5 : 0}
                  stroke='none'
                  isAnimationActive={false}
                >
                  {rows.map((row, i) => (
                    <Cell key={row.name} fill={CHART_COLORS[i]} />
                  ))}
                </Pie>
                <Tooltip
                  isAnimationActive={false}
                  wrapperStyle={{ zIndex: 1 }}
                  content={<ChartTip money={money} />}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className='pointer-events-none absolute inset-0 flex flex-col items-center justify-center'>
              <span className='text-xs text-on-surface-variant'>Total</span>
              <span className='text-base font-bold text-on-surface tabular-nums'>
                {total >= 1e7 ? money.compact(total) : money.whole(total)}
              </span>
            </div>
          </div>

          <ul className='w-full min-w-0 flex-1 space-y-3'>
            {rows.map((row, i) => (
              <li key={row.name} className='flex items-center gap-2.5 text-[13px]'>
                <span
                  className='h-2.5 w-2.5 shrink-0 rounded-full'
                  style={{ backgroundColor: CHART_COLORS[i] }}
                  aria-hidden
                />
                <span className='min-w-0 flex-1 truncate font-medium text-on-surface' title={row.name}>
                  {row.name}
                </span>
                <span className='font-semibold text-on-surface tabular-nums'>
                  {money.whole(row.amount)}
                </span>
                <span className='w-11 text-right text-xs text-on-surface-variant tabular-nums'>
                  {formatPercent(row.percent)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </DashboardCard>
  )
}
