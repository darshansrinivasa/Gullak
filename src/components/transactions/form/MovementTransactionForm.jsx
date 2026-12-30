import { ArrowRight } from 'lucide-react'
import { parseAmountValue } from '../../../utils/amountExpression'
import { useFormatCurrency } from '../../../hooks/useFormatCurrency'
import { isCreditCardAccount } from '../../../utils/creditCard'
import AccountSelectField from './AccountSelectField'
import AccountTypeBadge from './AccountTypeBadge'

function MovementArrow({ tone }) {
  return (
    <div className='hidden justify-center pb-2 sm:flex sm:items-center'>
      <span
        className={`flex h-10 w-10 items-center justify-center rounded-full ${tone}`}
      >
        <ArrowRight className='h-5 w-5' aria-hidden />
      </span>
    </div>
  )
}

export default function MovementTransactionForm({
  type,
  movementLabels,
  sourceAccountOptions,
  destinationAccountOptions,
  form,
  errors,
  onChange,
  sourceAccount,
  destinationAccount,
  movementPreview,
  arrowTone,
  warnings,
}) {
  const { formatCurrency } = useFormatCurrency()
  const amount = parseAmountValue(form.amount) ?? 0
  const sectionLabel =
    type === 'withdrawal'
      ? 'Withdrawal details'
      : type === 'deposit'
        ? 'Deposit details'
        : type === 'credit_card_payment'
          ? 'Credit card payment details'
          : 'Transfer details'

  const sectionTone =
    type === 'withdrawal'
      ? 'text-warning'
      : type === 'deposit'
        ? 'text-secondary'
        : type === 'credit_card_payment'
          ? 'text-secondary'
          : 'text-secondary'

  return (
    <fieldset>
      <legend
        className={`mb-3 text-xs font-semibold uppercase tracking-wide ${sectionTone}`}
      >
        {sectionLabel}
      </legend>

      {movementLabels?.hint && (
        <p className='mb-4 text-sm text-on-surface-variant'>
          {movementLabels.hint}
        </p>
      )}

      <div className='grid gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-end'>
        <AccountSelectField
          label={movementLabels?.source ?? 'From account'}
          name='sourceAccountId'
          value={form.sourceAccountId}
          accounts={sourceAccountOptions}
          error={errors.sourceAccountId}
          onChange={onChange}
        />
        <MovementArrow tone={arrowTone} />
        <AccountSelectField
          label={movementLabels?.destination ?? 'To account'}
          name='destinationAccountId'
          value={form.destinationAccountId}
          accounts={destinationAccountOptions}
          error={errors.destinationAccountId}
          onChange={onChange}
        />
      </div>

      {warnings.length > 0 && (
        <ul className='mt-4 space-y-1 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning'>
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}

      {movementPreview && (
        <p className='mt-4 rounded-lg bg-background px-3 py-2 text-sm text-on-surface-variant '>
          <span className='font-medium text-on-surface'>
            {sourceAccount?.accountName}
          </span>
          {sourceAccount && (
            <AccountTypeBadge account={sourceAccount} className='ml-2' />
          )}
          {' · '}
          Current: {formatCurrency(movementPreview.available)}
          {amount > 0 && (
            <>
              {' → '}
              After:{' '}
              <span
                className={
                  movementPreview.after < 0
                    ? 'font-medium text-warning'
                    : 'font-medium'
                }
              >
                {formatCurrency(movementPreview.after)}
              </span>
            </>
          )}
          {destinationAccount && amount > 0 && (
            <>
              {' · '}
              <span className='font-medium text-on-surface'>
                {destinationAccount.accountName}
              </span>
              <AccountTypeBadge account={destinationAccount} className='ml-2' />
              {isCreditCardAccount(destinationAccount)
                ? ` payment of ${formatCurrency(amount)} applied`
                : ` receives ${formatCurrency(amount)}`}
            </>
          )}
        </p>
      )}
    </fieldset>
  )
}
