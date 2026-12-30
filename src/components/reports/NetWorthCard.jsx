import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import dayjs from 'dayjs'
import { useFormatCurrency } from '../../hooks/useFormatCurrency'
import { formatDate, formatPercent } from '../../utils/format'
import { AXIS_TICK, GRID_STROKE } from '../charts/theme'
import ChartTip from '../dashboard/ChartTip'
import ReportCard, { ReportEmpty } from './ReportCard'

export default function NetWorthCard({ netWorth }) {
  const {
    formatCurrencyShort: format,
    formatCurrencyBrief: brief,
    formatCurrencyWhole: whole,
  } = useFormatCurrency()
  const points = (netWorth?.history ?? []).map((row) => ({
    date: row.snapshotDate,
    value: row.netWorth,
  }))
  const { start, end, change = 0, changePercent = 0 } = netWorth?.growth ?? {}

  let sentence = null
  if (points.length > 1) {
    const since = formatDate(start.snapshotDate)
    if (change === 0) {
      sentence = `Net worth is the same as on ${since}.`
    } else {
      // A percentage only makes sense when starting from a positive amount.
      const by =
        start.netWorth > 0
          ? formatPercent(Math.abs(changePercent))
          : format(Math.abs(change))
      sentence = `Net worth ${change > 0 ? 'grew' : 'fell'} ${by} since ${since}, from ${brief(start.netWorth)} to ${brief(end.netWorth)}.`
    }
  }

  const sameMonth =
    points.length > 1 &&
    dayjs(points[0].date).isSame(points[points.length - 1].date, 'month')

  return (
    <ReportCard
      title='Net worth growth'
      description={sentence}
      value={end ? format(end.netWorth) : null}
      valueTone={change < 0 ? 'text-error' : 'text-success'}
    >
      {points.length > 1 ? (
        <div className='h-64'>
          <ResponsiveContainer width='100%' height='100%'>
            <AreaChart
              data={points}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id='report-net-worth' x1='0' y1='0' x2='0' y2='1'>
                  <stop offset='0%' stopColor='var(--kl-primary)' stopOpacity={0.3} />
                  <stop offset='100%' stopColor='var(--kl-primary)' stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke={GRID_STROKE}
                strokeDasharray='3 3'
              />
              <XAxis
                dataKey='date'
                tickFormatter={(date) =>
                  dayjs(date).format(sameMonth ? 'D MMM' : 'MMM YY')
                }
                tick={AXIS_TICK}
                tickLine={false}
                axisLine={false}
                minTickGap={40}
              />
              <YAxis
                domain={['auto', 'auto']}
                tickCount={4}
                tickFormatter={(value) => brief(value)}
                tick={AXIS_TICK}
                tickLine={false}
                axisLine={false}
                width={62}
              />
              <Tooltip
                isAnimationActive={false}
                cursor={{ stroke: 'var(--chart-cursor-line)' }}
                content={
                  <ChartTip
                    money={{ whole }}
                    titleKey='date'
                    names={{ value: 'Net worth' }}
                  />
                }
              />
              <Area
                type='linear'
                dataKey='value'
                stroke='var(--kl-primary)'
                strokeWidth={2.5}
                fill='url(#report-net-worth)'
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <ReportEmpty>
          Not enough history in this period yet. The app saves your net worth
          once a day when you open it.
        </ReportEmpty>
      )}
    </ReportCard>
  )
}
