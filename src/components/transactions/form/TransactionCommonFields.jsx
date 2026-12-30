import Input from '../../ui/Input'
import { useFormatCurrency } from '../../../hooks/useFormatCurrency'
import {
  isAmountExpression,
  parseAmountExpression,
} from '../../../utils/amountExpression'

export default function TransactionCommonFields({
  form,
  errors,
  onChange,
  notePlaceholder = 'Add a note (optional)',
}) {
  const { formatCurrency } = useFormatCurrency()
  const amountResult = parseAmountExpression(form.amount)
  const showExpressionPreview =
    isAmountExpression(form.amount) &&
    amountResult.valid &&
    amountResult.value !== null &&
    amountResult.value > 0

  return (
    <fieldset className='grid gap-4 sm:grid-cols-2'>
      <legend className='sr-only'>Amount and date</legend>

      <div>
        <Input
          label='Amount (₹)'
          name='amount'
          type='text'
          inputMode='decimal'
          placeholder='0 or 18+27+190'
          value={form.amount}
          onChange={onChange}
          required
        />
        {showExpressionPreview && (
          <p className='mt-1 text-xs text-on-surface-variant'>
            = {formatCurrency(amountResult.value)}
          </p>
        )}
        {errors.amount && (
          <p className='mt-1 text-xs text-error'>{errors.amount}</p>
        )}
      </div>

      <div>
        <Input
          label='Date'
          name='date'
          type='date'
          value={form.date}
          onChange={onChange}
          required
        />
        {errors.date && (
          <p className='mt-1 text-xs text-error'>{errors.date}</p>
        )}
      </div>

      <Input
        label='Note (optional)'
        name='note'
        placeholder={notePlaceholder}
        value={form.note}
        onChange={onChange}
        className='sm:col-span-2'
      />
    </fieldset>
  )
}
