import { formatPercent } from '../../utils/format'

function Sparkline({ values, color }) {
  if (values.length < 2 || values.every((v) => v === values[0])) return null
  const min = Math.min(...values)
  const range = Math.max(...values) - min
  const points = values
    .map(
      (v, i) =>
        `${2 + (i / (values.length - 1)) * 72},${28 - ((v - min) / range) * 24}`,
    )
    .join(' ')
  return (
    <svg
      viewBox='0 0 76 32'
      className='h-8 w-[76px] shrink-0 max-xl:hidden'
      aria-hidden
    >
      <polyline
        points={points}
        fill='none'
        stroke={color}
        strokeWidth='2'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  )
}

function Ring({ percent }) {
  const r = 20
  const length = 2 * Math.PI * r
  const filled = Math.min(100, Math.max(0, percent)) / 100
  return (
    <svg viewBox='0 0 48 48' className='h-12 w-12 shrink-0' aria-hidden>
      <g fill='none' strokeWidth='5' transform='rotate(-90 24 24)'>
        <circle
          cx='24'
          cy='24'
          r={r}
          stroke='var(--kl-surface-container-high)'
        />
        {filled > 0 ? (
          <circle
            cx='24'
            cy='24'
            r={r}
            stroke='var(--kl-primary)'
            strokeLinecap='round'
            strokeDasharray={`${filled * length} ${length}`}
          />
        ) : null}
      </g>
    </svg>
  )
}

function Stat({ label, value, detail, detailClass, children, className = '' }) {
  return (
    <div
      className={`kl-card flex min-w-0 items-center justify-between gap-3 max-sm:p-4 xl:flex-1 ${className}`}
    >
      <div className='min-w-0'>
        <p className='text-[13px] font-medium text-on-surface-variant'>
          {label}
        </p>
        <p className='mt-0.5 break-words text-xl font-bold tracking-tight text-on-surface tabular-nums lg:text-[26px] lg:leading-8'>
          {value}
        </p>
        <p
          className={`mt-0.5 text-xs font-medium ${detailClass ?? 'text-on-surface-variant'}`}
        >
          {detail}
        </p>
      </div>
      {children}
    </div>
  )
}

// Compared with the same days of last month (see compareWithLastMonth).
function changeText(percent) {
  if (percent == null) return 'This month'
  if (Math.abs(percent) < 0.05) return 'Same as last month'
  return `${percent > 0 ? 'Up' : 'Down'} ${formatPercent(Math.abs(percent))} vs last month`
}

export default function MonthStats({
  income,
  expense,
  incomeChange,
  expenseChange,
  trends,
  money,
}) {
  const saved = income - expense
  const rate = income > 0 ? (saved / income) * 100 : null

  let savingsDetail = 'No income recorded this month'
  if (rate != null) {
    savingsDetail =
      saved >= 0
        ? `${money.whole(saved)} saved this month`
        : `${money.whole(-saved)} overspent this month`
  }

  return (
    <section
      aria-label='This month'
      className='grid grid-cols-2 gap-4 md:grid-cols-3 xl:col-span-4 xl:flex xl:flex-col'
    >
      <Stat
        label='Income'
        value={money.whole(income)}
        detail={changeText(incomeChange)}
        detailClass={incomeChange > 0 ? 'text-success' : undefined}
      >
        <Sparkline
          values={trends.map((t) => t.income)}
          color='var(--chart-income)'
        />
      </Stat>
      <Stat
        label='Expenses'
        value={money.whole(expense)}
        detail={changeText(expenseChange)}
      >
        <Sparkline
          values={trends.map((t) => t.expense)}
          color='var(--chart-expense)'
        />
      </Stat>
      <Stat
        label='Savings rate'
        value={rate == null ? '—' : formatPercent(Math.max(0, rate))}
        detail={savingsDetail}
        detailClass={saved < 0 && rate != null ? 'text-error' : undefined}
        className='max-md:col-span-2'
      >
        <Ring percent={rate ?? 0} />
      </Stat>
    </section>
  )
}
