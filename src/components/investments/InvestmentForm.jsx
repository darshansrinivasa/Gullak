import { useEffect, useMemo, useRef, useState } from 'react'
import Input from '../ui/Input'
import Select from '../ui/Select'
import Button from '../ui/Button'
import CategoryGroupFields from '../categories/CategoryGroupFields'
import { useCategories } from '../../context/CategoryContext'
import { INVESTMENT_ACCOUNT_TYPE_OPTIONS } from '../../data/accountTypes'
import { filterBankOperationalAccounts } from '@shared/runtime/accountClassification.js'
import { supportsPortfolioSync } from '../../data/brokerSync/index.js'
import { getProviderOptions } from '../../data/investmentProviders'
import { STOCK_ENTRY_MODES } from '../../data/stockEntryModes'
import PortfolioSyncPanel from './PortfolioSyncPanel'
import { validateInvestmentForm } from '../../utils/investmentValidation'
import {
  buildInvestmentAccountPayload,
  formStateFromAccount,
} from '../../utils/investmentPayload'
import RichTextEditor from '../ui/RichTextEditor'
import { sanitizeRichTextHtml } from '../../utils/richText'
import { formatDate, formatGainPercent } from '../../utils/format'
import { useFormatCurrency } from '../../hooks/useFormatCurrency'
import { computeRdTotals } from '../../utils/rdCalculations'
import {
  computeStockCurrentTotal,
  computeStockGainLoss,
  computeStockInvestedTotal,
} from '../../utils/stockCalculations'

const emptyBase = {
  accountType: 'stocks',
  providerName: '',
  linkedBankAccountId: '',
  includeInTotal: true,
  notes: '',
  accountName: '',
  goalId: '',
  groupId: '',
  categoryId: '',
  currentBalance: '',
  stockName: '',
  stockSymbol: '',
  quantity: '',
  averageBuyPrice: '',
  totalInvested: '',
  investmentDate: '',
  currentMarketPrice: '',
  fdStartDate: '',
  fdMaturityDate: '',
  principalAmount: '',
  interestRate: '',
  expectedMaturityAmount: '',
  fdNumber: '',
  rdStartDate: '',
  rdMaturityDate: '',
  monthlyContribution: '',
}

function Section({ title, children, visible = true }) {
  if (!visible) return null
  return (
    <fieldset className='space-y-4 animate-in fade-in duration-200'>
      {title ? (
        <legend className='mb-1 text-xs font-semibold uppercase tracking-wide text-secondary'>
          {title}
        </legend>
      ) : null}
      {children}
    </fieldset>
  )
}

export default function InvestmentForm({
  initial,
  liquidAccounts = [],
  goals = [],
  existingAccounts = [],
  createAccount,
  updateAccount,
  onSubmit,
  onCancel,
  onSyncComplete,
  onPortfolioSyncFinish,
  submitLabel = 'Add investment',
  loading = false,
}) {
  const { formatCurrency } = useFormatCurrency()
  const { expenseCategories, expenseGroups } = useCategories()
  const [form, setForm] = useState(() => {
    if (!initial) return { ...emptyBase }
    return { ...emptyBase, ...formStateFromAccount(initial) }
  })
  const [error, setError] = useState('')
  const [stockEntryMode, setStockEntryMode] = useState(STOCK_ENTRY_MODES.MANUAL)
  const totalInvestedManualRef = useRef(false)

  useEffect(() => {
    if (!form.categoryId || form.groupId) return
    const cat = expenseCategories.find((c) => c.id === form.categoryId)
    if (cat?.groupId) {
      setForm((prev) => ({ ...prev, groupId: cat.groupId }))
    }
  }, [form.categoryId, form.groupId, expenseCategories])

  const filteredExpenseCategories = useMemo(() => {
    if (!form.groupId) return []
    return expenseCategories.filter((c) => (c.groupId ?? '') === form.groupId)
  }, [expenseCategories, form.groupId])

  useEffect(() => {
    if (!initial || initial.accountType !== 'stocks') return
    const state = formStateFromAccount(initial)
    const auto = computeStockInvestedTotal(
      state.quantity,
      state.averageBuyPrice,
    )
    const stored = Number(state.totalInvested)
    if (
      auto != null &&
      Number.isFinite(stored) &&
      Math.abs(stored - auto) > 0.01
    ) {
      totalInvestedManualRef.current = true
    }
  }, [initial])

  const accountType = form.accountType
  const providerOptions = useMemo(
    () => getProviderOptions(accountType, liquidAccounts),
    [accountType, liquidAccounts],
  )

  const bankFundingAccounts = useMemo(
    () => filterBankOperationalAccounts(liquidAccounts),
    [liquidAccounts],
  )

  const isStocks = accountType === 'stocks'
  const showPortfolioSync =
    isStocks && !initial && supportsPortfolioSync(accountType)
  const isPortfolioSync =
    showPortfolioSync && stockEntryMode === STOCK_ENTRY_MODES.PORTFOLIO_SYNC
  const isFd = accountType === 'fd'
  const isRd = accountType === 'rd'
  const isBankLinked = isFd || isRd
  const isGeneric = !isStocks && !isFd && !isRd

  const rdProgress = useMemo(() => {
    if (!isRd) return null
    return computeRdTotals({
      rdStartDate: form.rdStartDate,
      rdMaturityDate: form.rdMaturityDate,
      monthlyContribution: form.monthlyContribution,
    })
  }, [isRd, form.rdStartDate, form.rdMaturityDate, form.monthlyContribution])

  const stockDerived = useMemo(() => {
    if (!isStocks) return null
    const invested = Number(form.totalInvested) || 0
    const currentValue =
      computeStockCurrentTotal(form.quantity, form.currentMarketPrice) ??
      invested
    const { gainLoss, gainLossPercent } = computeStockGainLoss(
      invested,
      currentValue,
    )
    return { invested, currentValue, gainLoss, gainLossPercent }
  }, [isStocks, form.quantity, form.totalInvested, form.currentMarketPrice])

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target

    if (isStocks && name === 'totalInvested') {
      totalInvestedManualRef.current = true
      setForm((prev) => ({ ...prev, [name]: value }))
      return
    }

    if (name === 'groupId') {
      setForm((prev) => ({
        ...prev,
        groupId: value,
        categoryId: '',
      }))
      return
    }

    if (isStocks && (name === 'quantity' || name === 'averageBuyPrice')) {
      totalInvestedManualRef.current = false
      setForm((prev) => {
        const next = { ...prev, [name]: value }
        const auto = computeStockInvestedTotal(
          next.quantity,
          next.averageBuyPrice,
        )
        if (auto != null) {
          next.totalInvested = String(auto)
        }
        return next
      })
      return
    }

    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const handleTypeChange = (e) => {
    const nextType = e.target.value
    totalInvestedManualRef.current = false
    setStockEntryMode(STOCK_ENTRY_MODES.MANUAL)
    setForm((prev) => ({
      ...emptyBase,
      accountType: nextType,
      includeInTotal: prev.includeInTotal,
      notes: prev.notes,
      goalId: prev.goalId,
      groupId: prev.groupId,
      categoryId: prev.categoryId,
    }))
    setError('')
  }

  const handleEntryModeChange = (e) => {
    setStockEntryMode(e.target.value)
    setError('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    const validationError = validateInvestmentForm(accountType, form)
    if (validationError) {
      setError(validationError)
      return
    }

    onSubmit(
      buildInvestmentAccountPayload(
        accountType,
        { ...form, notes: sanitizeRichTextHtml(form.notes) },
        liquidAccounts,
      ),
    )
  }

  return (
    <form onSubmit={handleSubmit} className='space-y-6'>
      <Section title='1 · Investment type'>
        <Select
          label='Investment type'
          name='accountType'
          value={form.accountType}
          onChange={handleTypeChange}
        >
          {INVESTMENT_ACCOUNT_TYPE_OPTIONS.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </Select>
      </Section>

      {showPortfolioSync ? (
        <Section title='2 · Entry mode'>
          <Select
            label='Entry mode'
            name='stockEntryMode'
            value={stockEntryMode}
            onChange={handleEntryModeChange}
          >
            <option value={STOCK_ENTRY_MODES.MANUAL}>Manual entry</option>
            <option value={STOCK_ENTRY_MODES.PORTFOLIO_SYNC}>
              Portfolio sync
            </option>
          </Select>
        </Section>
      ) : null}

      {isPortfolioSync ? (
        <Section title='3 · Portfolio sync'>
          <PortfolioSyncPanel
            existingAccounts={existingAccounts}
            createAccount={createAccount}
            updateAccount={updateAccount}
            onSyncComplete={onSyncComplete}
            onFinish={onPortfolioSyncFinish}
          />
        </Section>
      ) : null}

      <Section title='2 · Platform / provider' visible={!isPortfolioSync}>
        {isBankLinked ? (
          <Select
            label='Linked bank account'
            name='linkedBankAccountId'
            value={form.linkedBankAccountId}
            onChange={handleChange}
            required
          >
            <option value=''>Select bank account…</option>
            {providerOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
                {opt.providerName ? ` · ${opt.providerName}` : ''}
              </option>
            ))}
          </Select>
        ) : (
          <Select
            label={isStocks ? 'Broker / platform' : 'Platform / provider'}
            name='providerName'
            value={form.providerName}
            onChange={handleChange}
            required={isStocks}
          >
            <option value=''>Select…</option>
            {providerOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        )}
        {isBankLinked && liquidAccounts.length === 0 ? (
          <p className='text-xs text-warning'>
            Add a savings or salary account first to link FD/RD.
          </p>
        ) : null}
        {!isBankLinked && !isPortfolioSync ? (
          <Select
            label='Funding account'
            name='linkedBankAccountId'
            value={form.linkedBankAccountId}
            onChange={handleChange}
            required={!initial}
          >
            <option value=''>Select bank account…</option>
            {bankFundingAccounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.accountName}
                {account.providerName ? ` · ${account.providerName}` : ''}
              </option>
            ))}
          </Select>
        ) : null}
        {!isBankLinked &&
        !isPortfolioSync &&
        bankFundingAccounts.length === 0 ? (
          <p className='text-xs text-warning'>
            Add a savings or salary account to fund this investment.
          </p>
        ) : null}
      </Section>

      <Section title='3 · Investment details' visible={!isPortfolioSync}>
        {isStocks ? (
          <FieldGroup className='space-y-4'>
            <Input
              label='Stock name'
              name='stockName'
              value={form.stockName}
              onChange={handleChange}
              placeholder='e.g. Reliance Industries'
              required
            />
            <Input
              label='Symbol / ticker (optional)'
              name='stockSymbol'
              value={form.stockSymbol}
              onChange={handleChange}
              placeholder='e.g. RELIANCE'
            />
            <FieldGroup className='grid gap-4 sm:grid-cols-2'>
              <Input
                label='Quantity (shares)'
                name='quantity'
                type='number'
                min='0'
                step='any'
                value={form.quantity}
                onChange={handleChange}
                required
              />
              <Input
                label='Average buy price (₹)'
                name='averageBuyPrice'
                type='number'
                min='0'
                step='0.01'
                value={form.averageBuyPrice}
                onChange={handleChange}
                required
              />
            </FieldGroup>
            <div>
              <Input
                label='Total invested amount (₹)'
                name='totalInvested'
                type='number'
                min='0'
                step='0.01'
                value={form.totalInvested}
                onChange={handleChange}
                required
              />
              <p className='mt-1 text-xs text-on-surface-variant'>
                Auto-calculated from quantity × average buy price; edit manually
                for brokerage, fees, or corrections.
              </p>
            </div>
            <Input
              label='Investment date'
              name='investmentDate'
              type='date'
              value={form.investmentDate}
              onChange={handleChange}
            />
            <FieldGroup className='grid gap-4 sm:grid-cols-2'>
              <Input
                label='Current market price (₹ per share, optional)'
                name='currentMarketPrice'
                type='number'
                min='0'
                step='0.01'
                value={form.currentMarketPrice}
                onChange={handleChange}
                placeholder='e.g. 1700'
              />
              <div>
                <p className='mb-1.5 text-sm font-medium text-on-surface'>
                  Current value (₹)
                </p>
                <p className='rounded-lg border border-outline-variant bg-background px-3 py-2 text-sm font-medium tabular-nums text-on-surface '>
                  {stockDerived?.currentValue != null
                    ? formatCurrency(stockDerived.currentValue)
                    : '—'}
                </p>
                <p className='mt-1 text-xs text-on-surface-variant'>
                  Quantity × current market price
                </p>
              </div>
            </FieldGroup>
            {stockDerived &&
            (stockDerived.invested > 0 || stockDerived.currentValue > 0) ? (
              <div className='grid gap-3 rounded-lg border border-outline-variant bg-background/80 p-3 text-sm sm:grid-cols-2 '>
                <div>
                  <p className='text-xs font-medium text-on-surface-variant'>
                    Gain / loss
                  </p>
                  <p
                    className={`mt-0.5 font-semibold tabular-nums ${
                      stockDerived.gainLoss >= 0 ? 'text-primary' : 'text-error'
                    }`}
                  >
                    {formatCurrency(stockDerived.gainLoss)}
                  </p>
                </div>
                <div>
                  <p className='text-xs font-medium text-on-surface-variant'>
                    Gain / loss %
                  </p>
                  <p
                    className={`mt-0.5 font-semibold tabular-nums ${
                      stockDerived.gainLoss >= 0 ? 'text-primary' : 'text-error'
                    }`}
                  >
                    {formatGainPercent(stockDerived.gainLossPercent)}
                  </p>
                </div>
              </div>
            ) : null}
          </FieldGroup>
        ) : null}

        {isFd ? (
          <FieldGroup>
            <Input
              label='Display name (optional)'
              name='accountName'
              value={form.accountName}
              onChange={handleChange}
              placeholder='Auto-generated from bank if empty'
            />
            <FieldGroup className='grid gap-4 sm:grid-cols-2'>
              <Input
                label='FD start date'
                name='fdStartDate'
                type='date'
                value={form.fdStartDate}
                onChange={handleChange}
                required
              />
              <Input
                label='FD maturity date'
                name='fdMaturityDate'
                type='date'
                value={form.fdMaturityDate}
                onChange={handleChange}
                required
              />
            </FieldGroup>
            <Input
              label='Principal amount (₹)'
              name='principalAmount'
              type='number'
              min='0'
              step='0.01'
              value={form.principalAmount}
              onChange={handleChange}
              required
            />
            <FieldGroup className='grid gap-4 sm:grid-cols-2'>
              <Input
                label='Interest rate % (optional)'
                name='interestRate'
                type='number'
                min='0'
                step='0.01'
                value={form.interestRate}
                onChange={handleChange}
              />
              <Input
                label='Expected maturity (₹, optional)'
                name='expectedMaturityAmount'
                type='number'
                min='0'
                step='0.01'
                value={form.expectedMaturityAmount}
                onChange={handleChange}
              />
            </FieldGroup>
            <Input
              label='FD number (optional)'
              name='fdNumber'
              value={form.fdNumber}
              onChange={handleChange}
            />
            <p className='rounded-lg bg-warning/10 px-3 py-2 text-xs text-warning'>
              FD is treated as a locked holding — balance reflects principal
              until maturity.
            </p>
          </FieldGroup>
        ) : null}

        {isRd ? (
          <FieldGroup>
            <Input
              label='Display name (optional)'
              name='accountName'
              value={form.accountName}
              onChange={handleChange}
              placeholder='Auto-generated from bank if empty'
            />
            <FieldGroup className='grid gap-4 sm:grid-cols-2'>
              <Input
                label='RD start date'
                name='rdStartDate'
                type='date'
                value={form.rdStartDate}
                onChange={handleChange}
                required
              />
              <Input
                label='RD maturity date'
                name='rdMaturityDate'
                type='date'
                value={form.rdMaturityDate}
                onChange={handleChange}
                required
              />
            </FieldGroup>
            <Input
              label='Monthly contribution (₹)'
              name='monthlyContribution'
              type='number'
              min='0'
              step='0.01'
              value={form.monthlyContribution}
              onChange={handleChange}
              required
            />
            <FieldGroup className='grid gap-4 sm:grid-cols-2'>
              <Input
                label='Expected maturity (₹, optional)'
                name='expectedMaturityAmount'
                type='number'
                min='0'
                step='0.01'
                value={form.expectedMaturityAmount}
                onChange={handleChange}
              />
              <Input
                label='Interest rate % (optional)'
                name='interestRate'
                type='number'
                min='0'
                step='0.01'
                value={form.interestRate}
                onChange={handleChange}
              />
            </FieldGroup>

            <Section title='RD Progress' visible={Boolean(rdProgress)}>
              <div className='rounded-xl border border-outline-variant bg-background/60 p-4 text-sm '>
                <div className='grid gap-3 sm:grid-cols-2'>
                  <div>
                    <p className='text-xs font-medium text-on-surface-variant'>
                      Start date
                    </p>
                    <p className='mt-0.5 font-medium text-on-surface'>
                      {form.rdStartDate ? formatDate(form.rdStartDate) : '—'}
                    </p>
                  </div>
                  <div>
                    <p className='text-xs font-medium text-on-surface-variant'>
                      Maturity date
                    </p>
                    <p className='mt-0.5 font-medium text-on-surface'>
                      {form.rdMaturityDate
                        ? formatDate(form.rdMaturityDate)
                        : '—'}
                    </p>
                  </div>

                  <div>
                    <p className='text-xs font-medium text-on-surface-variant'>
                      Monthly contribution
                    </p>
                    <p className='mt-0.5 font-medium text-on-surface'>
                      {form.monthlyContribution
                        ? `${formatCurrency(Number(form.monthlyContribution))}/month`
                        : '—'}
                    </p>
                  </div>
                  <div>
                    <p className='text-xs font-medium text-on-surface-variant'>
                      Total tenure
                    </p>
                    <p className='mt-0.5 font-medium text-on-surface'>
                      {rdProgress?.isValid
                        ? `${rdProgress.totalMonths} months`
                        : '—'}
                    </p>
                  </div>

                  <div>
                    <p className='text-xs font-medium text-on-surface-variant'>
                      Completed installments
                    </p>
                    <p className='mt-0.5 font-medium text-on-surface'>
                      {rdProgress?.isValid ? rdProgress.completedMonths : '—'}
                    </p>
                  </div>
                  <div>
                    <p className='text-xs font-medium text-on-surface-variant'>
                      Remaining installments
                    </p>
                    <p className='mt-0.5 font-medium text-on-surface'>
                      {rdProgress?.isValid ? rdProgress.remainingMonths : '—'}
                    </p>
                  </div>

                  <div>
                    <p className='text-xs font-medium text-on-surface-variant'>
                      Current invested amount
                    </p>
                    <p className='mt-0.5 font-semibold text-on-surface'>
                      {rdProgress?.isValid
                        ? formatCurrency(rdProgress.currentInvestedAmount)
                        : '—'}
                    </p>
                  </div>
                  <div>
                    <p className='text-xs font-medium text-on-surface-variant'>
                      Remaining contribution
                    </p>
                    <p className='mt-0.5 font-medium text-on-surface'>
                      {rdProgress?.isValid
                        ? formatCurrency(rdProgress.remainingContribution)
                        : '—'}
                    </p>
                  </div>

                  <div className='sm:col-span-2'>
                    <p className='text-xs font-medium text-on-surface-variant'>
                      Expected maturity amount
                    </p>
                    <p className='mt-0.5 font-medium text-on-surface'>
                      {form.expectedMaturityAmount
                        ? formatCurrency(Number(form.expectedMaturityAmount))
                        : '—'}
                    </p>
                  </div>
                </div>

                {!rdProgress?.isValid ? (
                  <p className='mt-3 text-xs text-warning'>
                    RD progress needs a valid start date, maturity date, and
                    monthly contribution.
                  </p>
                ) : null}
              </div>
            </Section>
          </FieldGroup>
        ) : null}

        {isGeneric ? (
          <FieldGroup>
            <Input
              label='Investment name'
              name='accountName'
              value={form.accountName}
              onChange={handleChange}
              placeholder='e.g. Nifty 50 Index Fund'
              required
            />
            <Input
              label='Current balance (₹)'
              name='currentBalance'
              type='number'
              min='0'
              step='0.01'
              value={form.currentBalance}
              onChange={handleChange}
              required
            />
          </FieldGroup>
        ) : null}
      </Section>

      <Section title='4 · Net worth' visible={!isPortfolioSync}>
        <label className='flex cursor-pointer items-start gap-3 rounded-lg border border-outline-variant p-3 '>
          <input
            type='checkbox'
            name='includeInTotal'
            checked={form.includeInTotal}
            onChange={handleChange}
            className='mt-0.5 h-4 w-4 rounded border-outline-variant text-secondary focus:ring-secondary'
          />
          <span className='text-sm text-on-surface-variant'>
            <span className='font-medium text-on-surface'>
              Include in net worth
            </span>
            <span className='mt-0.5 block text-on-surface-variant'>
              When off, this holding is tracked but excluded from dashboard
              totals.
            </span>
          </span>
        </label>
      </Section>

      <Section title='Category (optional)' visible={!isPortfolioSync}>
        <CategoryGroupFields
          groupId={form.groupId}
          categoryId={form.categoryId}
          groupOptions={expenseGroups}
          categoryOptions={filteredExpenseCategories}
          onChange={handleChange}
        />
        <p className='text-xs text-on-surface-variant'>
          Uses the same categories as transactions and budgets. Assign later if
          you prefer — existing holdings stay valid without a category.
        </p>
      </Section>

      <Section title='Linked goal (optional)' visible={!isPortfolioSync}>
        <Select
          label='Linked goal'
          name='goalId'
          value={form.goalId}
          onChange={handleChange}
        >
          <option value=''>None</option>
          {goals.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </Select>
        {goals.length === 0 ? (
          <p className='text-xs text-on-surface-variant'>
            Create goals under the Goals tab to assign this investment to a
            target.
          </p>
        ) : null}
      </Section>

      <Section title='5 · Notes' visible={!isPortfolioSync}>
        <RichTextEditor
          label='Notes (optional)'
          value={form.notes}
          onChange={(html) => setForm((prev) => ({ ...prev, notes: html }))}
          placeholder='Folio number, SIP plan, reminders…'
        />
      </Section>

      {error ? <p className='text-sm text-error'>{error}</p> : null}

      {!isPortfolioSync ? (
        <FieldGroup className='flex gap-2 pt-2'>
          <Button type='submit' disabled={loading}>
            {submitLabel}
          </Button>
          {onCancel ? (
            <Button type='button' variant='secondary' onClick={onCancel}>
              Cancel
            </Button>
          ) : null}
        </FieldGroup>
      ) : onCancel ? (
        <FieldGroup className='flex gap-2 pt-2'>
          <Button type='button' variant='secondary' onClick={onCancel}>
            Cancel
          </Button>
        </FieldGroup>
      ) : null}
    </form>
  )
}

function FieldGroup({ children, className = 'space-y-4' }) {
  return <div className={className}>{children}</div>
}
