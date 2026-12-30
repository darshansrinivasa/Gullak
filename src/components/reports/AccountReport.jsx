import { useFormatCurrency } from '../../hooks/useFormatCurrency'
import ReportCard, { ReportEmpty } from './ReportCard'
import ReportStats from './ReportStats'

export default function AccountReport({ accounts, reconciliation }) {
  const { formatCurrencyShort: format, formatCurrencyWhole: whole } =
    useFormatCurrency()
  const active = accounts.filter((a) => a.transactionCount > 0)
  const net = reconciliation?.totalAdjustments ?? 0

  return (
    <div className='space-y-4 md:space-y-6'>
      <ReportCard
        title='Money in and out by account'
        description='Accounts with income or spending in this period.'
      >
        {active.length === 0 ? (
          <ReportEmpty>No income or spending in this period.</ReportEmpty>
        ) : (
          <div className='-mx-2 overflow-x-auto'>
            <table className='w-full text-right text-[13px] tabular-nums'>
              <thead className='text-xs text-on-surface-variant'>
                <tr>
                  <th className='px-2 pb-2 text-left font-medium'>Account</th>
                  <th className='px-2 pb-2 font-medium'>In</th>
                  <th className='px-2 pb-2 font-medium'>Out</th>
                  <th className='px-2 pb-2 font-medium max-sm:hidden'>
                    Transactions
                  </th>
                  <th className='px-2 pb-2 font-medium max-sm:hidden'>
                    Balance now
                  </th>
                </tr>
              </thead>
              <tbody>
                {active.map((a) => (
                  <tr
                    key={a.accountId}
                    className='border-t border-outline-variant'
                  >
                    <td className='px-2 py-2.5 text-left font-medium text-on-surface'>
                      {a.accountName}
                    </td>
                    <td className='px-2 py-2.5'>{whole(a.income)}</td>
                    <td className='px-2 py-2.5'>{whole(a.spendingTotal)}</td>
                    <td className='px-2 py-2.5 max-sm:hidden'>
                      {a.transactionCount}
                    </td>
                    <td className='px-2 py-2.5 max-sm:hidden'>
                      {whole(a.balance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ReportCard>
      {reconciliation?.count > 0 ? (
        <ReportStats
          items={[
            { label: 'Balance corrections', value: String(reconciliation.count) },
            {
              label: 'Net correction',
              value: `${net < 0 ? '−' : ''}${format(Math.abs(net))}`,
            },
            { label: 'Added', value: format(reconciliation.totalIncrease) },
            { label: 'Removed', value: format(reconciliation.totalDecrease) },
          ]}
        />
      ) : null}
    </div>
  )
}
