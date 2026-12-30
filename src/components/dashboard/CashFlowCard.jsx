import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import dayjs from 'dayjs'
import DashboardCard, { CardEmpty } from './DashboardCard'
import ChartTip from './ChartTip'
import { AXIS_TICK, GRID_STROKE } from '../charts/theme'

function Legend({ color, children }) {
  return (
    <span className='inline-flex items-center gap-1.5'>
      <span
        className='h-2.5 w-2.5 rounded-full'
        style={{ backgroundColor: color }}
        aria-hidden
      />
      {children}
    </span>
  )
}

/** Paired monthly bars, also used in Reports. */
export function IncomeExpenseBars({ data, money, hidden, height = 'h-52' }) {
  return (
    <>
      <div className='mb-3 flex gap-4 text-xs text-on-surface-variant'>
        <Legend color='var(--chart-income)'>Income</Legend>
        <Legend color='var(--chart-expense)'>Expenses</Legend>
      </div>
      <div className={height}>
        <ResponsiveContainer width='100%' height='100%'>
          <BarChart
            data={data}
            barGap={3}
            margin={{ top: 4, right: 0, left: 0, bottom: 0 }}
          >
            <CartesianGrid
              vertical={false}
              stroke={GRID_STROKE}
              strokeDasharray='3 3'
            />
            <XAxis
              dataKey='period'
              tickFormatter={(period) => dayjs(`${period}-01`).format('MMM')}
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              hide={hidden}
              tickCount={4}
              tickFormatter={money.axis}
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
              width={54}
            />
            <Tooltip
              isAnimationActive={false}
              cursor={{ fill: 'var(--chart-grid)' }}
              content={
                <ChartTip
                  money={money}
                  titleKey='label'
                  names={{ income: 'Income', expense: 'Expenses' }}
                />
              }
            />
            <Bar
              dataKey='income'
              fill='var(--chart-income)'
              radius={[5, 5, 0, 0]}
              barSize={14}
              isAnimationActive={false}
            />
            <Bar
              dataKey='expense'
              fill='var(--chart-expense)'
              radius={[5, 5, 0, 0]}
              barSize={14}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </>
  )
}

export default function CashFlowCard({ trends, net, money, hidden, className }) {
  const hasData = trends.some((t) => t.income > 0 || t.expense > 0)

  return (
    <DashboardCard
      title='Cash flow'
      className={className}
      aside={
        hasData ? (
          <span
            className={`text-[13px] font-semibold tabular-nums ${net < 0 ? 'text-error' : 'text-success'}`}
          >
            {net < 0 ? '−' : '+'}
            {money.whole(Math.abs(net))} this month
          </span>
        ) : null
      }
    >
      {hasData ? (
        <IncomeExpenseBars data={trends} money={money} hidden={hidden} />
      ) : (
        <CardEmpty to='/transactions?new=income' action='Add income'>
          Income and expenses for the last six months will show here.
        </CardEmpty>
      )}
    </DashboardCard>
  )
}
