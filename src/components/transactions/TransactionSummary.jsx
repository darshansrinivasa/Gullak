import { formatPercent } from '../../utils/format'

function Stat({ label, value, detail, tone = 'text-on-surface', className = '' }) {
  return (
    <div className={`kl-card min-w-0 max-sm:p-4 sm:px-6 ${className}`}>
      <p className='text-[13px] font-medium text-on-surface-variant'>{label}</p>
      <p
        className={`mt-1 break-words text-lg font-bold tracking-tight tabular-nums sm:text-xl lg:text-[26px] lg:leading-8 ${tone}`}
      >
        {value}
      </p>
      <p className='mt-1 text-xs text-on-surface-variant'>{detail}</p>
    </div>
  )
}

function changeText(percent, comparedWith) {
  if (percent == null) return null
  if (Math.abs(percent) < 0.05) return `Same as ${comparedWith}`
  return `${percent > 0 ? 'Up' : 'Down'} ${formatPercent(Math.abs(percent))} vs ${comparedWith}`
}

/** Totals for the transactions listed below it, so they follow the filters. */
export default function TransactionSummary({
  income,
  expense,
  incomeChange,
  expenseChange,
  comparedWith,
  fallbackDetail,
  format,
}) {
  const net = income - expense
  let netDetail = fallbackDetail
  if (income > 0) {
    netDetail =
      net >= 0
        ? `${formatPercent((net / income) * 100)} of income saved`
        : 'Spent more than earned'
  }

  return (
    <section
      aria-label='Totals'
      className='mb-4 grid grid-cols-2 gap-3 sm:gap-4 md:mb-6 md:grid-cols-3 xl:gap-6'
    >
      <Stat
        label='Money in'
        value={`${income > 0 ? '+' : ''}${format(income)}`}
        tone={income > 0 ? 'text-success' : undefined}
        detail={changeText(incomeChange, comparedWith) ?? fallbackDetail}
      />
      <Stat
        label='Money out'
        value={`${expense > 0 ? '−' : ''}${format(expense)}`}
        detail={changeText(expenseChange, comparedWith) ?? fallbackDetail}
      />
      <Stat
        label='Net'
        value={`${net > 0 ? '+' : net < 0 ? '−' : ''}${format(Math.abs(net))}`}
        tone={net > 0 ? 'text-success' : net < 0 ? 'text-error' : undefined}
        detail={netDetail}
        className='max-md:col-span-2'
      />
    </section>
  )
}
