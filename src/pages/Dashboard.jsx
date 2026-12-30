import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import { Search } from 'lucide-react'
import NetWorthHero from '../components/dashboard/NetWorthHero'
import MonthStats from '../components/dashboard/MonthStats'
import InsightCards from '../components/dashboard/InsightCards'
import SpendingCard from '../components/dashboard/SpendingCard'
import CashFlowCard from '../components/dashboard/CashFlowCard'
import {
  RecentTransactionsCard,
  UpcomingPaymentsCard,
} from '../components/dashboard/ActivityCards'
import SummaryCards from '../components/dashboard/SummaryCards'
import { useTransactions } from '../context/TransactionContext'
import { useAccounts } from '../context/AccountContext'
import { useCurrentUser } from '../context/CurrentUserContext'
import { useSettings } from '../context/SettingsContext.jsx'
import { useObligations } from '../context/ObligationContext'
import { useFinanceStats } from '../hooks/useFinanceStats'
import { useFormatCurrency } from '../hooks/useFormatCurrency'
import { useNetWorthHistory } from '../hooks/useNetWorthHistory'
import { usePersistentState } from '../hooks/usePersistentState'
import { useReports } from '../hooks/useReports'
import {
  areBalancesRevealed,
  setBalancesRevealed,
} from '../utils/balanceReveal'
import { getOutstanding } from '../utils/creditCard'
import { formatCurrencyCompact, formatCurrencyWhole } from '../utils/format'
import { getFirstName, getTimeGreeting } from '../utils/greeting'
import { getFdRdMaturities } from '../utils/maturity'
import { applyMonthYear } from '../utils/reportFilters'
import {
  buildDashboardInsights,
  buildNetWorthPoints,
  compareWithLastMonth,
  getNetWorthChange,
  getTopSpending,
  getUpcomingPayments,
} from '../utils/dashboardSummary'

const HIDDEN_AMOUNT = '••••••'

function useMonthReport(userId, month, year) {
  const filters = useMemo(() => applyMonthYear(month, year), [month, year])
  return useReports(userId, filters)
}

function DashboardSearch({ className, autoFocus }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    const q = query.trim()
    navigate(q ? `/transactions?q=${encodeURIComponent(q)}` : '/transactions')
  }

  return (
    <form role='search' onSubmit={handleSubmit} className={className}>
      <div className='relative'>
        <Search
          className='pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant'
          aria-hidden
        />
        <input
          type='search'
          enterKeyHint='search'
          aria-label='Search transactions'
          placeholder='Search transactions'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus={autoFocus}
          className='h-11 w-full rounded-full border border-outline-variant bg-surface-container-lowest pl-11 pr-4 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 max-md:text-base'
        />
      </div>
    </form>
  )
}

export default function Dashboard() {
  const { transactions } = useTransactions()
  const { accounts, operationalAccounts, investmentAccounts, wealthSummary, loading } =
    useAccounts()
  const { obligations } = useObligations()
  const { currentUser } = useCurrentUser()
  const { currency } = useFormatCurrency()
  const { preferences, loading: settingsLoading } = useSettings()
  const [keptHidden, setKeptHidden] = usePersistentState(
    'dashboard:hideAmounts',
    false,
  )
  const [revealed, setRevealed] = useState(() =>
    areBalancesRevealed(currentUser?.id),
  )
  // Until settings load we don't know whether to hide, so hide.
  const hidden =
    settingsLoading ||
    (preferences?.hideBalancesOnOpen ? !revealed : keptHidden)
  const toggleHidden = () => {
    setKeptHidden(!hidden)
    setRevealed(hidden)
    setBalancesRevealed(currentUser?.id, hidden)
  }
  const [searchOpen, setSearchOpen] = useState(false)

  const now = dayjs()
  const month = now.month() + 1
  const year = now.year()

  // Every amount on this page goes through these, so "Hide balance" covers all.
  const show = (format) => (amount) => (hidden ? HIDDEN_AMOUNT : format(amount))
  const money = {
    whole: show((n) => formatCurrencyWhole(n, currency)),
    axis: show((n) => formatCurrencyCompact(n, currency)),
    compact: show((n) => formatCurrencyCompact(n, currency, 2)),
  }

  const stats = useFinanceStats(transactions, { month, year })
  const { data: report } = useMonthReport(currentUser?.id, month, year)
  const { data: netWorthHistory } = useNetWorthHistory(currentUser?.id, 6)

  const netWorth = wealthSummary.netWorth
  const accountsLoading = loading && accounts.length === 0
  const debt = accounts
    .filter((a) => a.includeInTotal)
    .filter((a) => a.accountType === 'credit_card')
    .reduce((sum, a) => sum + getOutstanding(a), 0)

  const points = accountsLoading
    ? []
    : buildNetWorthPoints(netWorthHistory, netWorth, now)
  const spending = getTopSpending(report?.groupBreakdown)
  const trends = report?.monthlyTrends ?? []
  const payments = getUpcomingPayments(obligations, now)
  const budgets = [...(report?.budgetAnalytics?.budgetVsActual ?? [])].sort(
    (a, b) => b.usagePercent - a.usagePercent,
  )
  const goals = report?.goalAnalytics?.topByProgress ?? []

  const insights = buildDashboardInsights({
    payments,
    budgets,
    spending,
    maturities: getFdRdMaturities(investmentAccounts, now),
    income: stats.monthlyIncome,
    expense: stats.monthlyExpense,
    money: money.whole,
  })

  const accountNameById = Object.fromEntries(
    accounts.map((a) => [a.id, a.accountName]),
  )
  const firstName = currentUser?.name ? getFirstName(currentUser.name) : ''

  return (
    <>
      <header className='mb-5 md:mb-6'>
        <div className='flex items-center justify-between gap-4'>
          <div className='min-w-0'>
            <h1 className='truncate text-xl font-bold leading-8 tracking-tight text-on-surface sm:text-2xl'>
              {getTimeGreeting()}
              {firstName ? `, ${firstName}` : ''}
            </h1>
            <p className='text-[13px] text-on-surface-variant'>
              {now.format('dddd, D MMMM YYYY')}
            </p>
          </div>
          <DashboardSearch className='w-72 shrink-0 max-md:hidden' />
          <button
            type='button'
            aria-label='Search transactions'
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((open) => !open)}
            className='flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface md:hidden'
          >
            <Search className='h-5 w-5' aria-hidden />
          </button>
        </div>
        {searchOpen ? (
          <DashboardSearch className='mt-3 md:hidden' autoFocus />
        ) : null}
      </header>

      <div className='space-y-4 xl:space-y-6'>
        <div className='grid gap-4 xl:grid-cols-12 xl:gap-6'>
          <NetWorthHero
            netWorth={netWorth}
            debt={debt}
            points={points}
            change={getNetWorthChange(points)}
            loading={accountsLoading}
            money={money}
            hidden={hidden}
            onToggleHidden={toggleHidden}
          />
          <MonthStats
            income={stats.monthlyIncome}
            expense={stats.monthlyExpense}
            incomeChange={compareWithLastMonth(transactions, 'income', now)}
            expenseChange={compareWithLastMonth(transactions, 'expense', now)}
            trends={trends}
            money={money}
          />
        </div>

        <InsightCards insights={insights} />

        {/* Phones show what is due and recent activity before the charts. */}
        <div className='grid gap-4 lg:grid-cols-2 xl:gap-6'>
          <SpendingCard
            className='max-lg:order-3'
            rows={spending}
            total={stats.monthlyExpense}
            monthLabel={now.format('MMMM YYYY')}
            money={money}
          />
          <CashFlowCard
            className='max-lg:order-4'
            trends={trends}
            net={stats.monthlyIncome - stats.monthlyExpense}
            money={money}
            hidden={hidden}
          />
          <RecentTransactionsCard
            className='max-lg:order-2'
            transactions={transactions.slice(0, 5)}
            accountNameById={accountNameById}
            money={money}
          />
          <UpcomingPaymentsCard
            className='max-lg:order-1'
            payments={payments.slice(0, 4)}
            money={money}
          />
        </div>

        <SummaryCards
          accounts={operationalAccounts}
          budgets={budgets}
          goals={goals}
          money={money}
        />
      </div>
    </>
  )
}
