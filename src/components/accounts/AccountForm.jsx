import { useState } from 'react'
import Input from '../ui/Input'
import Select from '../ui/Select'
import Button from '../ui/Button'
import { getAccountTypesForContext } from '../../data/accountTypes'
import { useFormatCurrency } from '../../hooks/useFormatCurrency'
import RichTextEditor from '../ui/RichTextEditor'
import { sanitizeRichTextHtml } from '../../utils/richText'

const emptyForm = {
  accountName: '',
  providerName: '',
  accountType: 'savings',
  currentBalance: '',
  creditLimit: '',
  includeInTotal: true,
  notes: '',
}

function getDefaultType(accountContext) {
  return accountContext === 'investment' ? 'mutual_fund' : 'savings'
}

export default function AccountForm({
  initial,
  accountContext = 'liquid',
  onSubmit,
  onCancel,
  submitLabel = 'Save account',
  loading = false,
}) {
  const { formatCurrency } = useFormatCurrency()
  const typeOptions = getAccountTypesForContext(accountContext)
  const isInvestment = accountContext === 'investment'

  const [form, setForm] = useState(() => {
    if (!initial) {
      return { ...emptyForm, accountType: getDefaultType(accountContext) }
    }
    const initialOutstanding =
      initial.accountType === 'credit_card' &&
      Number(initial.currentBalance) < 0
        ? -Number(initial.currentBalance)
        : Number(initial.currentBalance ?? 0)
    return {
      accountName: initial.accountName ?? '',
      providerName: initial.providerName ?? '',
      accountType: initial.accountType ?? getDefaultType(accountContext),
      currentBalance: String(initialOutstanding),
      creditLimit:
        initial.creditLimit == null ? '' : String(initial.creditLimit),
      includeInTotal: initial.includeInTotal ?? true,
      notes: initial.notes ?? '',
    }
  })
  const [error, setError] = useState('')
  const isEditing = Boolean(initial)
  const isCreditCard = form.accountType === 'credit_card'

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    if (!form.accountName.trim()) {
      setError('Account name is required')
      return
    }

    if (isCreditCard) {
      const limit = Number(form.creditLimit)
      if (form.creditLimit === '' || Number.isNaN(limit) || limit < 0) {
        setError('Enter a valid credit limit')
        return
      }
      if (!isEditing) {
        const outstanding = Number(form.currentBalance)
        if (
          form.currentBalance === '' ||
          Number.isNaN(outstanding) ||
          outstanding < 0
        ) {
          setError('Enter a valid outstanding amount')
          return
        }
      }
    } else if (!isEditing) {
      const balance = Number(form.currentBalance)
      if (form.currentBalance === '' || Number.isNaN(balance) || balance < 0) {
        setError('Enter a valid starting balance')
        return
      }
    }

    const payload = {
      accountName: form.accountName.trim(),
      providerName: form.providerName.trim(),
      accountType: form.accountType,
      includeInTotal: form.includeInTotal,
      notes: sanitizeRichTextHtml(form.notes),
    }

    if (isCreditCard) {
      payload.creditLimit = Number(form.creditLimit)
    }

    if (!isEditing) {
      // Credit card outstanding is stored as negative balance (debt).
      payload.currentBalance = isCreditCard
        ? -Number(form.currentBalance)
        : Number(form.currentBalance)
    }

    onSubmit(payload)
  }

  return (
    <form onSubmit={handleSubmit} className='space-y-4'>
      <Input
        label={isInvestment ? 'Investment name' : 'Account name'}
        name='accountName'
        value={form.accountName}
        onChange={handleChange}
        placeholder={isInvestment ? 'e.g. Zerodha Stocks' : 'e.g. HDFC Salary'}
        required
        autoFocus
      />

      <Input
        label={isInvestment ? 'Platform / provider' : 'Bank / provider'}
        name='providerName'
        value={form.providerName}
        onChange={handleChange}
        placeholder={isInvestment ? 'e.g. Zerodha' : 'e.g. HDFC Bank'}
      />

      <Select
        label={isInvestment ? 'Investment type' : 'Account type'}
        name='accountType'
        value={form.accountType}
        onChange={handleChange}
      >
        {typeOptions.map((type) => (
          <option key={type.value} value={type.value}>
            {type.label}
          </option>
        ))}
      </Select>

      {isCreditCard && (
        <Input
          label='Credit limit (₹)'
          name='creditLimit'
          type='number'
          min='0'
          step='0.01'
          value={form.creditLimit}
          onChange={handleChange}
          placeholder='e.g. 100000'
          required
        />
      )}

      {isEditing ? (
        isCreditCard ? (
          <div className='rounded-lg border border-outline-variant p-3 text-sm text-on-surface-variant '>
            <p>
              Current outstanding:{' '}
              <span className='font-semibold text-on-surface'>
                {formatCurrency(
                  Number(initial.currentBalance) < 0
                    ? -Number(initial.currentBalance)
                    : 0,
                )}
              </span>
            </p>
            <p className='mt-2 text-xs text-on-surface-variant'>
              Add card spends as expenses and bill payments as transfers. Use
              Account Details to reconcile the outstanding amount.
            </p>
          </div>
        ) : (
          <div className='rounded-lg border border-outline-variant p-3 text-sm text-on-surface-variant '>
            <p>
              Current balance:{' '}
              <span className='font-semibold text-on-surface'>
                {formatCurrency(initial.currentBalance)}
              </span>
            </p>
            <p className='mt-1'>
              Opening balance:{' '}
              <span className='font-semibold text-on-surface'>
                {formatCurrency(initial.openingBalance)}
              </span>
            </p>
            <p className='mt-2 text-xs text-on-surface-variant'>
              Use Account Details to reconcile the current balance or adjust the
              opening balance.
            </p>
          </div>
        )
      ) : (
        <Input
          label={
            isCreditCard ? 'Current outstanding (₹)' : 'Opening balance (₹)'
          }
          name='currentBalance'
          type='number'
          min='0'
          step='0.01'
          value={form.currentBalance}
          onChange={handleChange}
          required
        />
      )}

      <RichTextEditor
        label='Notes (optional)'
        value={form.notes}
        onChange={(html) => setForm((prev) => ({ ...prev, notes: html }))}
        placeholder='e.g. folio #123 · reminders · statements'
      />

      <label className='flex cursor-pointer items-start gap-3 rounded-lg border border-outline-variant p-3 '>
        <input
          type='checkbox'
          name='includeInTotal'
          checked={form.includeInTotal}
          onChange={handleChange}
          className='mt-0.5 h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary'
        />
        <span className='text-sm text-on-surface-variant'>
          <span className='font-medium text-on-surface'>
            Include in net worth
          </span>
          <span className='mt-0.5 block text-on-surface-variant'>
            {isInvestment
              ? 'When off, this holding is tracked but excluded from dashboard totals.'
              : 'Count this account toward cash available and net worth.'}
          </span>
        </span>
      </label>

      {error && <p className='text-sm text-error'>{error}</p>}

      <div className='flex gap-2 pt-2'>
        <Button type='submit' disabled={loading}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button type='button' variant='secondary' onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  )
}
