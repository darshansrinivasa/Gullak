import { Link2Off } from 'lucide-react'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import { useFormatCurrency } from '../../hooks/useFormatCurrency'
import { getAccountTypeLabel } from '../../data/accountTypes'
import { getInvestmentAccountValue } from '../../utils/investmentAccountValue'

export default function LinkedInvestmentsList({ accounts = [], onUnlink }) {
  const { formatCurrency } = useFormatCurrency()

  if (!accounts.length) {
    return (
      <p className='rounded-lg border border-dashed border-outline-variant px-3 py-4 text-center text-sm text-on-surface-variant '>
        No linked investments yet. Use Link investments to assign holdings to
        this goal.
      </p>
    )
  }

  return (
    <ul className='space-y-2'>
      {accounts.map((acc) => (
        <li
          key={acc.id}
          className='flex flex-wrap items-center justify-between gap-2 rounded-lg border border-outline-variant/50 bg-background/40 px-3 py-3 '
        >
          <div className='min-w-0 flex-1'>
            <p className='truncate font-medium text-on-surface'>
              {acc.accountName}
            </p>
            <div className='mt-1 flex flex-wrap items-center gap-2'>
              <Badge variant='investment'>
                {getAccountTypeLabel(acc.accountType)}
              </Badge>
              {acc.providerName ? (
                <span className='truncate text-xs text-on-surface-variant'>
                  {acc.providerName}
                </span>
              ) : null}
            </div>
          </div>
          <div className='flex shrink-0 items-center gap-2'>
            <p className='text-sm font-semibold tabular-nums text-on-surface'>
              {formatCurrency(getInvestmentAccountValue(acc))}
            </p>
            {onUnlink ? (
              <Button
                type='button'
                variant='secondary'
                size='sm'
                className='px-2'
                onClick={() => onUnlink(acc)}
                aria-label={`Unlink ${acc.accountName}`}
                title='Unlink from goal'
              >
                <Link2Off className='h-4 w-4' />
              </Button>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  )
}
