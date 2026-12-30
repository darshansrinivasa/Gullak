import { useEffect, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download } from 'lucide-react'
import Header from '../components/layout/Header'
import AccountReport from '../components/reports/AccountReport'
import BreakdownCard from '../components/reports/BreakdownCard'
import BudgetReport from '../components/reports/BudgetReport'
import CreditCardReport from '../components/reports/CreditCardReport'
import GoalReport from '../components/reports/GoalReport'
import IncomeExpenseCard, {
  MonthTable,
} from '../components/reports/IncomeExpenseCard'
import InsightCards from '../components/reports/InsightCards'
import InvestmentReport from '../components/reports/InvestmentReport'
import NetWorthCard from '../components/reports/NetWorthCard'
import ReportFilters from '../components/reports/ReportFilters'
import ReportStats from '../components/reports/ReportStats'
import Button from '../components/ui/Button'
import Chip from '../components/ui/Chip'
import ErrorNote from '../components/ui/ErrorNote'
import { useAccounts } from '../context/AccountContext'
import { useCurrentUser } from '../context/CurrentUserContext'
import { useFormatCurrency } from '../hooks/useFormatCurrency'
import { usePersistentState } from '../hooks/usePersistentState'
import { useReports } from '../hooks/useReports'
import { formatPercent } from '../utils/format'
import { buildReportCsv, downloadCsv } from '../utils/reportCsv'
import {
  formatFilterPeriodLabel,
  getDefaultReportFilters,
  resolveReportFilters,
} from '../utils/reportFilters'
import { REPORT_SECTIONS, sectionKeyFromUrlParam } from '../utils/reportSections'

function SummaryStats({ summary, typeFilter }) {
  const { formatCurrencyShort: format } = useFormatCurrency()
  const change =
    summary.previous?.transactionCount > 0
      ? summary.savings - summary.previous.savings
      : 0

  return (
    <ReportStats
      items={[
        typeFilter !== 'expense' && {
          label: 'Income',
          value: format(summary.income),
        },
        typeFilter !== 'income' && {
          label: 'Expense',
          value: format(summary.expense),
        },
        !typeFilter && {
          label: 'Saved',
          value: `${summary.savings < 0 ? '−' : ''}${format(Math.abs(summary.savings))}`,
          tone: summary.savings < 0 ? 'text-error' : 'text-success',
          detail: change
            ? `${format(Math.abs(change))} ${change > 0 ? 'more' : 'less'} than the period before`
            : null,
        },
        !typeFilter && {
          label: 'Savings rate',
          value: summary.income > 0 ? formatPercent(summary.savingsRate) : '—',
          detail: 'Of income in this period',
        },
        typeFilter && {
          label: 'Transactions',
          value: String(summary.transactionCount),
        },
      ]}
    />
  )
}

export default function Reports() {
  const { currentUser } = useCurrentUser()
  const { accounts, investmentAccounts, creditCardAccounts } = useAccounts()
  const [savedFilters, setSavedFilters] = usePersistentState(
    'reports:view',
    getDefaultReportFilters,
  )
  const [searchParams, setSearchParams] = useSearchParams()

  const filters = useMemo(
    () =>
      resolveReportFilters({
        ...savedFilters,
        // The saved account may have been deleted since.
        accountId: accounts.some((a) => a.id === savedFilters.accountId)
          ? savedFilters.accountId
          : '',
      }),
    [savedFilters, accounts],
  )
  const {
    data,
    insights: allInsights,
    loading,
    error,
  } = useReports(currentUser?.id, filters)
  // Savings make no sense when only income or only expenses are included.
  const insights = filters.transactionType
    ? allInsights.filter((i) => !i.id.startsWith('savings'))
    : allInsights
  const periodLabel = formatFilterPeriodLabel(filters)

  const hasContent = {
    insights: insights.length > 0,
    budget: data?.budgetAnalytics?.budgetVsActual?.some((r) => r.budgeted > 0),
    investment: investmentAccounts.length > 0,
    goals: data?.goalAnalytics?.allSummaries?.length > 0,
    'credit-card': creditCardAccounts.length > 0,
  }
  const sections = REPORT_SECTIONS.filter((s) => hasContent[s.key] ?? true)
  const wanted = sectionKeyFromUrlParam(searchParams.get('section'))
  const active = sections.some((s) => s.key === wanted) ? wanted : 'summary'

  // Phones scroll the tabs sideways, so bring the chosen one into view.
  const tabsRef = useRef(null)
  useEffect(() => {
    const tabs = tabsRef.current
    const tab = tabs?.querySelector('[aria-pressed=true]')
    if (tab) {
      tabs.scrollLeft =
        tab.offsetLeft - (tabs.clientWidth - tab.offsetWidth) / 2
    }
  }, [active, sections.length])

  const handleExport = () => {
    const csv = buildReportCsv({ periodLabel, data, insights })
    const date = new Date().toISOString().slice(0, 10)
    downloadCsv(`report-${date}.csv`, csv)
  }

  const months = data?.monthlyTrends ?? []
  const typeFilter = filters.transactionType
  const incomeExpense = (
    <IncomeExpenseCard
      months={months}
      summary={data?.summary}
      typeFilter={typeFilter}
      netPeriod={
        ['last_6_months', 'this_year'].includes(filters.preset)
          ? null
          : periodLabel
      }
    />
  )

  const renderSection = () => {
    switch (active) {
      case 'insights':
        return <InsightCards insights={insights} />
      case 'income-expense':
        return (
          <>
            {incomeExpense}
            <MonthTable months={months} />
          </>
        )
      case 'category-spending':
        return (
          <div className='grid items-start gap-4 md:gap-6 lg:grid-cols-2'>
            <BreakdownCard
              title='By category'
              items={(data.categoryBreakdown ?? []).map((row) => ({
                label: row.category,
                amount: row.amount,
              }))}
            />
            <BreakdownCard
              title='By group'
              items={(data.groupBreakdown ?? []).map((row) => ({
                label: row.group,
                amount: row.amount,
              }))}
            />
          </div>
        )
      case 'net-worth':
        return <NetWorthCard netWorth={data.netWorth} />
      case 'budget':
        return <BudgetReport budget={data.budgetAnalytics} />
      case 'investment':
        return (
          <InvestmentReport
            analytics={data.investmentAnalytics}
            rdProgress={data.rdProgress}
            accounts={investmentAccounts}
          />
        )
      case 'goals':
        return <GoalReport goals={data.goalAnalytics} />
      case 'credit-card':
        return <CreditCardReport />
      case 'account':
        return (
          <AccountReport
            accounts={data.accountAnalytics ?? []}
            reconciliation={data.reconciliationSummary}
          />
        )
      default:
        return (
          <>
            <SummaryStats summary={data.summary} typeFilter={typeFilter} />
            <NetWorthCard netWorth={data.netWorth} />
            {incomeExpense}
          </>
        )
    }
  }

  return (
    <>
      <Header
        title='Reports'
        description={periodLabel}
        action={
          <Button
            variant='secondary'
            aria-label='Export CSV'
            title='Export CSV'
            onClick={handleExport}
            disabled={loading || !data}
            className='h-10 w-10 px-0! max-md:h-11 max-md:w-11'
          >
            <Download className='h-4 w-4' aria-hidden />
          </Button>
        }
      />

      <ReportFilters
        filters={filters}
        onChange={setSavedFilters}
        accounts={accounts}
      />

      <div
        ref={tabsRef}
        role='group'
        aria-label='Report'
        className='relative -mx-4 my-4 flex gap-2 overflow-x-auto px-4 py-0.5 md:mx-0 md:mb-6 md:flex-wrap md:px-0'
      >
        {sections.map((s) => (
          <Chip
            key={s.key}
            active={active === s.key}
            onClick={() =>
              setSearchParams(s.key === 'summary' ? {} : { section: s.key }, {
                replace: true,
              })
            }
          >
            {s.label}
          </Chip>
        ))}
      </div>

      <ErrorNote>{error}</ErrorNote>

      {data ? (
        <div
          aria-busy={loading}
          className={`space-y-4 transition-opacity md:space-y-6 ${loading ? 'opacity-60' : ''}`}
        >
          {renderSection()}
        </div>
      ) : loading ? (
        <p className='text-sm text-on-surface-variant'>Loading reports…</p>
      ) : null}
    </>
  )
}
