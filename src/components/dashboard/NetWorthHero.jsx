import { Link } from 'react-router-dom'
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  CalendarCheck,
  Eye,
  EyeOff,
  Plus,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatPercent } from '../../utils/format'
import ChartTip from './ChartTip'

const TICK = { fontSize: 11, fill: '#a9bdc2' }

export default function NetWorthHero({
  netWorth,
  debt,
  points,
  change,
  loading,
  money,
  hidden,
  onToggleHidden,
}) {
  const latest = points[points.length - 1]
  const up = change ? change.amount >= 0 : true
  const ChangeIcon = up ? ArrowUpRight : ArrowDownRight

  return (
    <section
      aria-label='Total net worth'
      className='kl-hero flex min-w-0 flex-col gap-5 p-5 sm:p-6 xl:col-span-8'
    >
      <div>
        <div className='flex items-center justify-between gap-3'>
          <h2 className='text-sm font-medium text-[#5eead4]'>
            Total net worth
          </h2>
          <button
            type='button'
            onClick={onToggleHidden}
            className='kl-hero-action'
          >
            {hidden ? (
              <Eye className='h-4 w-4' aria-hidden />
            ) : (
              <EyeOff className='h-4 w-4' aria-hidden />
            )}
            {hidden ? 'Show balance' : 'Hide balance'}
          </button>
        </div>

        <div className='mt-1 flex flex-wrap items-center gap-x-4 gap-y-2'>
          <p className='text-4xl font-extrabold tracking-tight tabular-nums sm:text-[52px] sm:leading-[60px]'>
            {loading ? '…' : money.whole(netWorth)}
          </p>
          {change && change.amount !== 0 ? (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
                up
                  ? 'bg-[#0d2e22] text-[#6ee7b7]'
                  : 'bg-[#35141c] text-[#fda4af]'
              }`}
            >
              <ChangeIcon className='h-3.5 w-3.5' aria-hidden />
              {up ? 'Up' : 'Down'}{' '}
              {change.percent != null
                ? formatPercent(Math.abs(change.percent))
                : money.whole(Math.abs(change.amount))}{' '}
              since {change.since}
            </span>
          ) : null}
        </div>
        {!loading ? (
          <p className='kl-hero-muted mt-1.5 text-sm tabular-nums'>
            Assets {money.whole(netWorth + debt)} · Debt {money.whole(debt)}
          </p>
        ) : null}
      </div>

      {points.length > 1 ? (
        <div className='h-40 sm:h-44'>
          <ResponsiveContainer width='100%' height='100%'>
            <AreaChart
              data={points}
              margin={{ top: 10, right: 14, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id='net-worth-fill' x1='0' y1='0' x2='0' y2='1'>
                  <stop offset='0%' stopColor='#2dd4bf' stopOpacity={0.35} />
                  <stop offset='100%' stopColor='#2dd4bf' stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke='rgb(169 189 194 / 0.16)'
                strokeDasharray='3 3'
              />
              <XAxis
                dataKey='date'
                tickFormatter={(date) =>
                  points.find((p) => p.date === date)?.label ?? ''
                }
                tick={TICK}
                tickLine={false}
                axisLine={false}
                padding={{ left: 12, right: 4 }}
                minTickGap={16}
              />
              <YAxis
                hide={hidden}
                domain={['auto', 'auto']}
                tickCount={4}
                tickFormatter={money.compact}
                tick={TICK}
                tickLine={false}
                axisLine={false}
                width={62}
              />
              <Tooltip
                isAnimationActive={false}
                cursor={{ stroke: '#a9bdc2', strokeDasharray: '4 6' }}
                content={
                  <ChartTip
                    money={money}
                    titleKey='date'
                    names={{ value: 'Net worth' }}
                  />
                }
              />
              <Area
                type='linear'
                dataKey='value'
                stroke='#2dd4bf'
                strokeWidth={2.5}
                fill='url(#net-worth-fill)'
                isAnimationActive={false}
                dot={points.length <= 6 ? { r: 2.5, fill: '#2dd4bf', stroke: 'none' } : false}
                activeDot={{ r: 5, fill: '#2dd4bf', stroke: '#0e2226' }}
              />
              <ReferenceDot
                x={latest.date}
                y={latest.value}
                r={5}
                fill='#2dd4bf'
                stroke='#0e2226'
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className='kl-hero-muted flex min-h-24 flex-1 items-center text-sm'>
          Your net worth chart will appear here as you use the app over the
          coming days.
        </p>
      )}

      <div className='mt-auto flex flex-wrap gap-2'>
        {/* On phones the bottom bar already has an Add button. */}
        <Link
          to='/transactions?new=expense'
          className='kl-hero-action kl-hero-action-primary max-md:hidden'
        >
          <Plus className='h-4 w-4' aria-hidden />
          Add
        </Link>
        <Link to='/transactions?new=transfer' className='kl-hero-action'>
          <ArrowLeftRight className='h-4 w-4 text-[#2dd4bf]' aria-hidden />
          Transfer
        </Link>
        <Link to='/obligations' className='kl-hero-action'>
          <CalendarCheck className='h-4 w-4 text-[#2dd4bf]' aria-hidden />
          Pay due
        </Link>
      </div>
    </section>
  )
}
