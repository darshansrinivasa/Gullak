import { getAccountTypeLabel } from '../../data/accountTypes'
import { useFormatCurrency } from '../../hooks/useFormatCurrency'
import { formatDate, formatPercent } from '../../utils/format'
import {
  getFdRdMaturities,
  splitMaturitiesByHorizon,
  sumMaturityAmount,
} from '../../utils/maturity'
import BreakdownCard from './BreakdownCard'
import ReportStats from './ReportStats'

export default function InvestmentReport({ analytics, rdProgress, accounts }) {
  const { formatCurrencyShort: format } = useFormatCurrency()
  const { next30, next90 } = splitMaturitiesByHorizon(
    getFdRdMaturities(accounts),
  )
  const within90 = [...next30, ...next90]
  const nextRd = rdProgress?.upcomingMaturities?.[0]
  const allocation = analytics?.allocation ?? []

  return (
    <div className='space-y-4 md:space-y-6'>
      <ReportStats
        items={[
          {
            label: 'Current value',
            value: format(allocation.reduce((sum, a) => sum + a.amount, 0)),
            detail: 'As of today',
          },
          {
            label: 'Holdings',
            value: String(analytics?.activeCount ?? 0),
            detail:
              [
                analytics?.maturedCount
                  ? `${analytics.maturedCount} matured`
                  : null,
                analytics?.closedCount
                  ? `${analytics.closedCount} closed earlier`
                  : null,
              ]
                .filter(Boolean)
                .join(' · ') || null,
          },
          {
            label: 'Maturing in 30 days',
            value: format(sumMaturityAmount(next30)),
            detail: `${next30.length} deposit${next30.length === 1 ? '' : 's'}`,
          },
          {
            label: 'Maturing in 90 days',
            value: format(sumMaturityAmount(within90)),
            detail: `${within90.length} deposit${within90.length === 1 ? '' : 's'}`,
          },
        ]}
      />
      <BreakdownCard
        title='Allocation by type'
        items={allocation.map((a) => ({
          label: getAccountTypeLabel(a.accountType),
          amount: a.amount,
        }))}
        empty='No investments yet.'
      />
      {rdProgress?.rdCount > 0 ? (
        <ReportStats
          items={[
            {
              label: 'Paid into recurring deposits',
              value: format(rdProgress.totalContributed),
              detail: `${rdProgress.activeCount} still running`,
            },
            {
              label: 'Average completion',
              value: formatPercent(rdProgress.averageCompletionPercent),
            },
            {
              label: 'Next to mature',
              value: nextRd ? formatDate(nextRd.maturityDate) : 'None',
              detail: nextRd?.name,
            },
          ]}
        />
      ) : null}
    </div>
  )
}
