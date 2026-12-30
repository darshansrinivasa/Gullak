import DashboardCard, { CardEmpty } from './DashboardCard'
import { getAccountTypeLabel } from '../../data/accountTypes'
import { getCreditLimit, isCreditCardAccount } from '../../utils/creditCard'

function Progress({ percent, className, label }) {
  const value = Math.min(100, Math.max(0, percent))
  return (
    <div
      role='progressbar'
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      className='my-2 h-1.5 overflow-hidden rounded-full bg-surface-container-high'
    >
      <div
        className={`h-full rounded-full ${className}`}
        style={{ width: `${value}%` }}
      />
    </div>
  )
}

const BUDGET_TONES = {
  exceeded: { bar: 'bg-error', text: 'text-error' },
  near_limit: { bar: 'bg-warning', text: 'text-warning' },
}

function ProgressRow({ name, percent, detail, bar = 'bg-primary', text }) {
  return (
    <li>
      <div className='flex items-center justify-between gap-3 text-sm'>
        <span className='truncate font-semibold text-on-surface'>{name}</span>
        <span
          className={`shrink-0 text-xs font-semibold tabular-nums ${text ?? 'text-on-surface-variant'}`}
        >
          {Math.round(percent)}%
        </span>
      </div>
      <Progress percent={percent} className={bar} label={name} />
      <p className='text-xs text-on-surface-variant tabular-nums'>{detail}</p>
    </li>
  )
}

export default function SummaryCards({ accounts, budgets, goals, money }) {
  return (
    <div className='hidden gap-4 md:grid md:grid-cols-2 xl:grid-cols-3 xl:gap-6'>
      <DashboardCard title='Accounts' to='/accounts'>
        {accounts.length === 0 ? (
          <CardEmpty to='/accounts' action='Add account'>
            Add a bank account, wallet or card to begin.
          </CardEmpty>
        ) : (
          <ul className='divide-y divide-outline-variant'>
            {accounts.slice(0, 4).map((a) => {
              const limit = isCreditCardAccount(a) ? getCreditLimit(a) : null
              return (
                <li
                  key={a.id}
                  className='flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0'
                >
                  <span className='min-w-0'>
                    <span className='block truncate text-sm font-semibold text-on-surface'>
                      {a.accountName}
                    </span>
                    <span className='block truncate text-xs text-on-surface-variant'>
                      {getAccountTypeLabel(a.accountType)}
                      {limit ? ` · Limit ${money.whole(limit)}` : ''}
                    </span>
                  </span>
                  <span className='shrink-0 text-sm font-semibold text-on-surface tabular-nums'>
                    {money.whole(a.currentBalance)}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </DashboardCard>

      <DashboardCard title='Budgets' to='/budgets'>
        {budgets.length === 0 ? (
          <CardEmpty to='/budgets' action='Set a budget'>
            Set a monthly limit for the categories you want to control.
          </CardEmpty>
        ) : (
          <ul className='space-y-4'>
            {budgets.slice(0, 3).map((b) => (
              <ProgressRow
                key={b.categoryName}
                name={b.categoryName}
                percent={b.usagePercent}
                detail={`${money.whole(b.actual)} of ${money.whole(b.budgeted)}`}
                {...BUDGET_TONES[b.status]}
              />
            ))}
          </ul>
        )}
      </DashboardCard>

      <DashboardCard
        title='Goals'
        to='/goals'
        className='md:max-xl:col-span-2'
      >
        {goals.length === 0 ? (
          <CardEmpty to='/goals' action='Create a goal'>
            Save towards something, such as an emergency fund.
          </CardEmpty>
        ) : (
          <ul className='space-y-4'>
            {goals.slice(0, 3).map((g) => (
              <ProgressRow
                key={g.id}
                name={g.name}
                percent={g.progressPercent}
                detail={`${money.whole(g.currentAmount)} of ${money.whole(g.targetAmount)}`}
              />
            ))}
          </ul>
        )}
      </DashboardCard>
    </div>
  )
}
