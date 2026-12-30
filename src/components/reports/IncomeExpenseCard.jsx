import dayjs from 'dayjs'
import { useFormatCurrency } from '../../hooks/useFormatCurrency'
import { formatPercent } from '../../utils/format'
import { IncomeExpenseBars } from '../dashboard/CashFlowCard'
import ReportCard, { ReportEmpty } from './ReportCard'

/**
 * `months` covers the trend window; `summary` covers the chosen period only.
 * Pass `netPeriod` when the two differ, so the net figure says what it covers.
 */
export default function IncomeExpenseCard({
  months,
  summary,
  typeFilter,
  netPeriod,
}) {
  const {
    formatCurrencyShort: format,
    formatCurrencyWhole: whole,
    formatCurrencyCompact: axis,
  } = useFormatCurrency()
  const hasData = months.some((m) => m.income > 0 || m.expense > 0)
  const net = summary?.savings ?? 0
  // Net means nothing when only income or only expenses are included.
  const showNet = hasData && !typeFilter

  const best = [...months].sort((a, b) => b.savings - a.savings)[0]
  let sentence = null
  if (showNet && best?.savings > 0) {
    const rate =
      best.income > 0
        ? ` (${formatPercent((best.savings / best.income) * 100)} of income)`
        : ''
    sentence = `${dayjs(`${best.period}-01`).format('MMMM')} was the best of these ${months.length} months, with ${whole(best.savings)} saved${rate}.`
  }

  return (
    <ReportCard
      title='Income vs expense'
      description={sentence}
      value={
        showNet
          ? `${net < 0 ? '−' : '+'}${format(Math.abs(net))} net${netPeriod ? `, ${netPeriod}` : ''}`
          : null
      }
      valueTone={net < 0 ? 'text-error' : 'text-success'}
    >
      {hasData ? (
        <IncomeExpenseBars data={months} money={{ whole, axis }} height='h-64' />
      ) : (
        <ReportEmpty>No income or expenses in these months.</ReportEmpty>
      )}
    </ReportCard>
  )
}

export function MonthTable({ months }) {
  const { formatCurrencyWhole: format } = useFormatCurrency()
  const invested = months.some((m) => m.investmentFlow !== 0)
  const signed = (n) => `${n < 0 ? '−' : ''}${format(Math.abs(n))}`

  return (
    <ReportCard title='Month by month'>
      <div className='-mx-2 overflow-x-auto'>
        <table className='w-full text-right text-[13px] tabular-nums'>
          <thead className='text-xs text-on-surface-variant'>
            <tr>
              <th className='px-2 pb-2 text-left font-medium'>Month</th>
              <th className='px-2 pb-2 font-medium'>Income</th>
              <th className='px-2 pb-2 font-medium'>Expense</th>
              <th className='px-2 pb-2 font-medium'>Saved</th>
              {invested ? (
                <th className='px-2 pb-2 font-medium max-sm:hidden'>Invested</th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {[...months].reverse().map((m) => (
              <tr key={m.period} className='border-t border-outline-variant'>
                <td className='whitespace-nowrap px-2 py-2.5 text-left font-medium text-on-surface'>
                  {m.label}
                </td>
                <td className='px-2 py-2.5'>{format(m.income)}</td>
                <td className='px-2 py-2.5'>{format(m.expense)}</td>
                <td
                  className={`px-2 py-2.5 font-semibold ${m.savings < 0 ? 'text-error' : 'text-on-surface'}`}
                >
                  {signed(m.savings)}
                </td>
                {invested ? (
                  <td className='px-2 py-2.5 max-sm:hidden'>
                    {signed(m.investmentFlow)}
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ReportCard>
  )
}
