import { Link } from 'react-router-dom'
import dayjs from 'dayjs'
import {
  CreditCard,
  House,
  Repeat,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react'
import DashboardCard, { CardEmpty } from './DashboardCard'
import { formatDueLabel } from '../../utils/dashboardSummary'
import { obligationTypeLabel } from '../../utils/obligations'
import { describeTransaction } from '../../utils/transactionDisplay'
import IconTile from '../ui/IconTile'

const OBLIGATION_ICONS = {
  rent: House,
  insurance: ShieldCheck,
  credit_card_payment: CreditCard,
  sip: TrendingUp,
  rd_contribution: TrendingUp,
}

const ROW =
  '-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors duration-150 hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'

export function RecentTransactionsCard({
  transactions,
  accountNameById,
  money,
  className,
}) {
  return (
    <DashboardCard
      title='Recent transactions'
      to='/transactions'
      className={className}
    >
      {transactions.length === 0 ? (
        <CardEmpty to='/transactions?new=expense' action='Add transaction'>
          Your latest transactions will show here.
        </CardEmpty>
      ) : (
        <ul className='divide-y divide-outline-variant'>
          {transactions.map((t) => {
            const accountId =
              t.type === 'income'
                ? (t.destinationAccountId ?? t.accountId)
                : (t.sourceAccountId ?? t.accountId)
            const row = describeTransaction(t, accountNameById)
            return (
              <li key={t.id}>
                <Link
                  to={
                    accountId
                      ? `/transactions?account=${accountId}`
                      : '/transactions'
                  }
                  className={ROW}
                >
                  <IconTile
                    icon={row.icon}
                    className={
                      row.isIncome ? 'bg-success/15 text-success' : undefined
                    }
                  />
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
                      {money.whole(t.amount)}
                    </span>
                    <span className='block text-xs text-on-surface-variant'>
                      {dayjs(t.date).format('D MMM YYYY')}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </DashboardCard>
  )
}

function dueTone(days) {
  if (days < 0) return 'bg-error-container text-on-error-container'
  if (days <= 7) return 'bg-warning/15 text-warning'
  return 'bg-surface-container text-on-surface-variant'
}

export function UpcomingPaymentsCard({ payments, money, className }) {
  return (
    <DashboardCard
      title='Upcoming payments'
      to='/obligations'
      className={className}
    >
      {payments.length === 0 ? (
        <CardEmpty to='/obligations' action='Add an obligation'>
          Add rent, EMIs or insurance to see what is due next.
        </CardEmpty>
      ) : (
        <ul className='divide-y divide-outline-variant'>
          {payments.map((p) => (
            <li key={p.id}>
              <Link to='/obligations' className={ROW}>
                <IconTile
                  icon={OBLIGATION_ICONS[p.frequency] ?? Repeat}
                  className={dueTone(p.days)}
                />
                <span className='min-w-0 flex-1'>
                  <span className='block truncate text-sm font-semibold text-on-surface'>
                    {p.name}
                  </span>
                  <span className='mt-1 flex items-center gap-2 text-xs text-on-surface-variant'>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 font-medium ${dueTone(p.days)}`}
                    >
                      {formatDueLabel(p.days)}
                    </span>
                    <span className='truncate max-sm:hidden'>
                      {obligationTypeLabel(p.frequency)}
                    </span>
                  </span>
                </span>
                <span className='shrink-0 text-right tabular-nums'>
                  <span className='block text-sm font-semibold text-on-surface'>
                    {money.whole(p.amount)}
                  </span>
                  <span className='block text-xs text-on-surface-variant'>
                    {dayjs(p.dueDate).format('D MMM YYYY')}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  )
}
