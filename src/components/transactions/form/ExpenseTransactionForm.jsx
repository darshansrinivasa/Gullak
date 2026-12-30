import Select from '../../ui/Select'
import { parseAmountValue } from '../../../utils/amountExpression'
import { useFormatCurrency } from '../../../hooks/useFormatCurrency'
import { getAvailableBalance } from '../../../utils/transactionValidation'
import AccountSelectField from './AccountSelectField'
import AccountTypeBadge from './AccountTypeBadge'

export default function ExpenseTransactionForm({
  form,
  errors,
  onChange,
  accounts,
  groupOptions,
  categoryOptions,
  selectedAccount,
  editing,
}) {
  const { formatCurrency } = useFormatCurrency()
  const amount = parseAmountValue(form.amount) ?? 0
  const rawAvailable = selectedAccount
    ? getAvailableBalance(selectedAccount, editing)
    : null
  const available = Number.isFinite(rawAvailable) ? rawAvailable : null
  const after =
    available !== null && amount > 0 ? available - amount : available

  return (
    <fieldset className='grid gap-4 sm:grid-cols-2'>
      <legend className='mb-1 text-xs font-semibold uppercase tracking-wide text-error'>
        Expense details
      </legend>

      <AccountSelectField
        label='Account'
        name='accountId'
        value={form.accountId}
        accounts={accounts}
        error={errors.accountId}
        onChange={onChange}
      />

      <div>
        <Select
          label='Category group'
          name='groupId'
          value={form.groupId}
          onChange={onChange}
          required
        >
          <option value='' disabled>
            {groupOptions?.length ? 'Select group' : 'Loading groups…'}
          </option>
          {(groupOptions ?? []).map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </Select>
        {errors.groupId && (
          <p className='mt-1 text-xs text-error'>{errors.groupId}</p>
        )}
      </div>

      <div>
        <Select
          label='Category'
          name='categoryId'
          value={form.categoryId}
          onChange={onChange}
          required
          disabled={!form.groupId}
        >
          <option value='' disabled>
            {!form.groupId
              ? 'Select group first'
              : categoryOptions.length
                ? 'Select category'
                : 'No categories in this group'}
          </option>
          {categoryOptions.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </Select>
        {errors.categoryId && (
          <p className='mt-1 text-xs text-error'>{errors.categoryId}</p>
        )}
      </div>

      {selectedAccount && available !== null && (
        <p className='sm:col-span-2 rounded-lg bg-background px-3 py-2 text-sm text-on-surface-variant '>
          <span className='font-medium text-on-surface'>
            {selectedAccount.accountName}
          </span>
          <AccountTypeBadge account={selectedAccount} className='ml-2' />
          {' · '}
          Available: {formatCurrency(available)}
          {amount > 0 && (
            <>
              {' → '}
              After:{' '}
              <span
                className={
                  after < 0 ? 'font-medium text-warning' : 'font-medium'
                }
              >
                {formatCurrency(after)}
              </span>
            </>
          )}
          {after !== null && after < 0 && amount > 0 && (
            <span className='mt-1 block text-xs text-warning'>
              This expense exceeds the available balance. You can still save
              after confirming the warning.
            </span>
          )}
        </p>
      )}
    </fieldset>
  )
}
