import Card from '../ui/Card'
import { formatDate } from '../../utils/format'
import { useFormatCurrency } from '../../hooks/useFormatCurrency'

function InfoRow({ label, value, emphasize = false }) {
  return (
    <div className='flex items-baseline justify-between gap-4 border-b border-outline-variant/50 py-3 last:border-b-0 '>
      <span className='text-sm text-on-surface-variant'>{label}</span>
      <span
        className={
          emphasize
            ? 'text-lg font-semibold text-on-surface'
            : 'text-sm font-medium text-on-surface'
        }
      >
        {value}
      </span>
    </div>
  )
}

export default function AccountInformationCard({
  account,
  latestReconciliation = null,
  reconciliationCount = 0,
  monthSpend = null,
}) {
  const { formatCurrency, formatBalanceChange } = useFormatCurrency()

  if (!account) return null

  const balanceChange =
    Number(account.currentBalance ?? 0) - Number(account.openingBalance ?? 0)

  return (
    <Card className='p-5'>
      <h3 className='mb-1 text-sm font-semibold uppercase tracking-wide text-on-surface-variant'>
        Account Information
      </h3>
      <div className='mt-2'>
        <InfoRow
          label='Opening Balance'
          value={formatCurrency(account.openingBalance)}
        />
        <InfoRow
          label='Current Balance'
          value={formatCurrency(account.currentBalance)}
          emphasize
        />
        <InfoRow
          label='Balance Change'
          value={formatBalanceChange(balanceChange)}
        />
        {monthSpend != null ? (
          <InfoRow label='Spent this month' value={formatCurrency(monthSpend)} />
        ) : null}
        <InfoRow label='Created' value={formatDate(account.createdAt)} />
        {latestReconciliation ? (
          <InfoRow
            label='Last Reconciliation'
            value={formatDate(latestReconciliation.createdAt)}
          />
        ) : null}
        {reconciliationCount > 0 ? (
          <InfoRow
            label='Total Reconciliations'
            value={String(reconciliationCount)}
          />
        ) : null}
      </div>
    </Card>
  )
}
