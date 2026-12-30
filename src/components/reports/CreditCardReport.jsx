import { useAccounts } from '../../context/AccountContext'
import { useTransactions } from '../../context/TransactionContext'
import { useFormatCurrency } from '../../hooks/useFormatCurrency'
import {
  getAvailableCredit,
  getCreditLimit,
  getCurrentMonthSpend,
  getOutstanding,
  getUtilization,
} from '../../utils/creditCard'
import Facts from '../ui/Facts'
import ProgressBar from '../ui/ProgressBar'
import ReportCard from './ReportCard'

/** Always shows today's position, whatever period is selected. */
export default function CreditCardReport() {
  const { creditCardAccounts } = useAccounts()
  const { transactions } = useTransactions()
  const { formatCurrencyShort: format } = useFormatCurrency()

  return (
    <div className='grid gap-4 md:gap-6 lg:grid-cols-2'>
      {creditCardAccounts.map((card) => {
        const limit = getCreditLimit(card)
        const used = getUtilization(card)
        const available = getAvailableCredit(card)
        const tone =
          used > 1 ? 'bg-error' : used >= 0.8 ? 'bg-warning' : 'bg-primary'
        return (
          <ReportCard
            key={card.id}
            title={card.accountName}
            description={card.providerName}
            value={used == null ? null : `${Math.round(used * 100)}% used`}
            valueTone={used > 1 ? 'text-error' : undefined}
          >
            {used == null ? null : (
              <ProgressBar
                label={`${card.accountName} limit used`}
                percent={used * 100}
                tone={tone}
                className='mb-3'
              />
            )}
            <Facts
              rows={[
                ['Outstanding', format(getOutstanding(card))],
                ['Limit', limit == null ? 'Not set' : format(limit)],
                [
                  available < 0 ? 'Over the limit by' : 'Available',
                  available == null ? null : format(Math.abs(available)),
                ],
                [
                  'Spent this month',
                  format(getCurrentMonthSpend(transactions, card.id)),
                ],
              ]}
            />
          </ReportCard>
        )
      })}
    </div>
  )
}
