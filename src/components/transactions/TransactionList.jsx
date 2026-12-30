import { Fragment } from 'react'
import dayjs from 'dayjs'
import IconTile from '../ui/IconTile'
import { describeTransaction } from '../../utils/transactionDisplay'

const HEAD = 'py-3.5 text-left text-xs font-medium text-on-surface-variant'

function tileTone(isIncome) {
  return isIncome ? 'bg-success/15 text-success' : undefined
}

/**
 * Newest-first list: a table on larger screens, two-line rows on phones.
 * Selecting a row opens it. The table's title button is the keyboard target.
 */
export default function TransactionList({
  transactions,
  accountNameById,
  viewAccountId = '',
  balanceById = null,
  showMonths = false,
  format,
  onSelect,
}) {
  const rows = transactions.map((t, i) => {
    const previous = transactions[i - 1]
    const startsMonth =
      showMonths && !(previous && dayjs(previous.date).isSame(t.date, 'month'))
    return {
      t,
      month: startsMonth ? dayjs(t.date).format('MMMM YYYY') : null,
      date: dayjs(t.date).format('D MMM YYYY'),
      balance: balanceById?.get(t.id),
      ...describeTransaction(t, accountNameById, viewAccountId),
    }
  })

  return (
    <div className='kl-card overflow-hidden p-0'>
      <ul className='md:hidden'>
        {rows.map((row) => (
          <Fragment key={row.t.id}>
            {row.month ? (
              <li className='bg-surface-container px-4 py-2 text-xs font-semibold text-on-surface-variant'>
                {row.month}
              </li>
            ) : null}
            <li className='border-t border-outline-variant first:border-t-0'>
              <button
                type='button'
                onClick={() => onSelect(row.t)}
                className='flex w-full items-center gap-3 px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary active:bg-surface-container'
              >
                <IconTile icon={row.icon} className={tileTone(row.isIncome)} />
                <span className='min-w-0 flex-1'>
                  <span className='block truncate text-sm font-semibold text-on-surface'>
                    {row.title}
                  </span>
                  <span className='block truncate text-xs text-on-surface-variant'>
                    {row.title === row.kind ? '' : `${row.kind} · `}
                    {row.account}
                  </span>
                </span>
                <span className='shrink-0 text-right tabular-nums'>
                  <span
                    className={`block text-sm font-semibold ${row.isIncome ? 'text-success' : 'text-on-surface'}`}
                  >
                    {row.sign}
                    {format(row.t.amount)}
                  </span>
                  <span className='block text-xs text-on-surface-variant'>
                    {row.date}
                  </span>
                </span>
              </button>
            </li>
          </Fragment>
        ))}
      </ul>

      <table className='w-full table-fixed text-sm max-md:hidden'>
        <thead>
          <tr className='border-b border-outline-variant'>
            <th className={`${HEAD} w-[32%] pl-6`}>Description</th>
            <th className={HEAD}>Category</th>
            <th className={HEAD}>Account</th>
            <th className={`${HEAD} w-28`}>Date</th>
            <th
              className={`${HEAD} w-32 text-right ${balanceById ? '' : 'pr-6'}`}
            >
              Amount
            </th>
            {balanceById ? (
              <th className={`${HEAD} w-36 pr-6 text-right`}>Balance</th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <Fragment key={row.t.id}>
              {row.month ? (
                <tr className='bg-surface-container'>
                  <th
                    scope='rowgroup'
                    colSpan={balanceById ? 6 : 5}
                    className='px-6 py-2 text-left text-xs font-semibold text-on-surface-variant'
                  >
                    {row.month}
                  </th>
                </tr>
              ) : null}
              <tr
                onClick={() => onSelect(row.t)}
                className='cursor-pointer border-b border-outline-variant transition-colors duration-150 last:border-b-0 hover:bg-surface-container'
              >
                <td className='py-2 pl-6 pr-4'>
                  <button
                    type='button'
                    aria-label={`Edit ${row.title}`}
                    className='flex w-full min-w-0 items-center gap-3 rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
                  >
                    <IconTile
                      icon={row.icon}
                      className={tileTone(row.isIncome)}
                    />
                    <span
                      className='truncate font-semibold text-on-surface'
                      title={row.title}
                    >
                      {row.title}
                    </span>
                  </button>
                </td>
                <td className='truncate pr-4 text-on-surface-variant'>
                  {row.kind}
                </td>
                <td
                  className='truncate pr-4 text-on-surface-variant'
                  title={row.account}
                >
                  {row.account}
                </td>
                <td className='text-on-surface-variant tabular-nums'>
                  {row.date}
                </td>
                <td
                  className={`text-right font-semibold tabular-nums ${balanceById ? '' : 'pr-6'} ${row.isIncome ? 'text-success' : 'text-on-surface'}`}
                >
                  {row.sign}
                  {format(row.t.amount)}
                </td>
                {balanceById ? (
                  <td className='pr-6 text-right text-on-surface-variant tabular-nums'>
                    {row.balance == null ? '—' : format(row.balance)}
                  </td>
                ) : null}
              </tr>
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}
