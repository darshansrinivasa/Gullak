import { useState } from 'react'
import Input from '../ui/Input'
import Select from '../ui/Select'
import Button from '../ui/Button'
import Card from '../ui/Card'
import { ACCOUNT_TYPES } from '../../data/accountTypes'

const emptyAccount = {
  accountName: '',
  providerName: '',
  accountType: 'salary',
  startingBalance: '',
  includeInTotal: true,
}

export default function OnboardingForm({
  onSubmit,
  submitLabel = 'Create profile',
  loading = false,
}) {
  const [step, setStep] = useState(1)
  const [name, setName] = useState('')
  const [account, setAccount] = useState(emptyAccount)
  const [error, setError] = useState('')

  const handleAccountChange = (e) => {
    const { name: field, value, type, checked } = e.target
    setAccount((prev) => ({
      ...prev,
      [field]: type === 'checkbox' ? checked : value,
    }))
  }

  const goToAccountStep = (e) => {
    e.preventDefault()
    setError('')
    if (!name.trim()) {
      setError('Please enter your full name')
      return
    }
    setStep(2)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    if (!account.accountName.trim()) {
      setError('Please enter an account name')
      return
    }

    if (account.startingBalance === '' || Number(account.startingBalance) < 0) {
      setError('Please enter a valid starting balance')
      return
    }

    onSubmit({
      name: name.trim(),
      account: {
        accountName: account.accountName.trim(),
        providerName: account.providerName.trim(),
        accountType: account.accountType,
        startingBalance: Number(account.startingBalance),
        includeInTotal: account.includeInTotal,
      },
    })
  }

  return (
    <Card className='w-full max-w-md'>
      <div className='mb-6 flex items-center gap-2'>
        <StepIndicator active={step >= 1} step={1} label='Profile' />
        <div className='h-px flex-1 bg-surface-container' />
        <StepIndicator active={step >= 2} step={2} label='First account' />
      </div>

      {step === 1 ? (
        <form onSubmit={goToAccountStep} className='space-y-4'>
          <Input
            label='Full name'
            name='name'
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder='e.g. John Doe'
            autoFocus
            required
          />

          {error && <p className='text-sm text-error'>{error}</p>}

          <Button type='submit' className='w-full' size='lg'>
            Continue
          </Button>
        </form>
      ) : (
        <form onSubmit={handleSubmit} className='space-y-4'>
          <Input
            label='Account name'
            name='accountName'
            value={account.accountName}
            onChange={handleAccountChange}
            placeholder='e.g. HDFC Salary'
            autoFocus
            required
          />

          <Input
            label='Bank / provider'
            name='providerName'
            value={account.providerName}
            onChange={handleAccountChange}
            placeholder='e.g. HDFC Bank'
          />

          <Select
            label='Account type'
            name='accountType'
            value={account.accountType}
            onChange={handleAccountChange}
          >
            {ACCOUNT_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </Select>

          <Input
            label='Starting balance (₹)'
            name='startingBalance'
            type='number'
            min='0'
            step='0.01'
            value={account.startingBalance}
            onChange={handleAccountChange}
            placeholder='e.g. 25000'
            required
          />

          <label className='flex cursor-pointer items-start gap-3 rounded-lg border border-outline-variant p-3 '>
            <input
              type='checkbox'
              name='includeInTotal'
              checked={account.includeInTotal}
              onChange={handleAccountChange}
              className='mt-0.5 h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary'
            />
            <span className='text-sm text-on-surface-variant'>
              <span className='font-medium text-on-surface'>
                Include in dashboard total
              </span>
              <span className='mt-0.5 block text-on-surface-variant'>
                When enabled, this balance counts toward your net worth on the
                dashboard.
              </span>
            </span>
          </label>

          {error && <p className='text-sm text-error'>{error}</p>}

          <div className='flex gap-2'>
            <Button
              type='button'
              variant='secondary'
              className='flex-1'
              onClick={() => {
                setStep(1)
                setError('')
              }}
              disabled={loading}
            >
              Back
            </Button>
            <Button
              type='submit'
              className='flex-1'
              size='lg'
              disabled={loading}
            >
              {submitLabel}
            </Button>
          </div>
        </form>
      )}
    </Card>
  )
}

function StepIndicator({ active, step, label }) {
  return (
    <div className='flex flex-col items-center gap-1'>
      <span
        className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
          active
            ? 'bg-primary text-on-primary'
            : 'bg-surface-container text-on-surface-variant'
        }`}
      >
        {step}
      </span>
      <span className='text-xs text-on-surface-variant'>{label}</span>
    </div>
  )
}
