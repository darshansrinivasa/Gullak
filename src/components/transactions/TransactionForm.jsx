import { useEffect, useMemo, useRef, useState } from 'react'
import dayjs from 'dayjs'
import { Link } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import Button from '../ui/Button'
import ConfirmDialog from '../ui/ConfirmDialog'
import { useAccounts } from '../../context/AccountContext'
import { useCategories } from '../../context/CategoryContext'
import { useSettings } from '../../context/SettingsContext.jsx'
import TransactionTypeSelector from './form/TransactionTypeSelector'
import FormRevealSection from './form/FormRevealSection'
import TransactionCommonFields from './form/TransactionCommonFields'
import IncomeTransactionForm from './form/IncomeTransactionForm'
import ExpenseTransactionForm from './form/ExpenseTransactionForm'
import MovementTransactionForm from './form/MovementTransactionForm'
import {
  buildInitialForm,
  defaultMovementAccounts,
  defaultGroupAndCategoryForType,
} from './form/formUtils'
import { useFormatCurrency } from '../../hooks/useFormatCurrency'
import { parseAmountValue } from '../../utils/amountExpression'
import {
  isAccountMovementType,
  isInvestmentTransactionType,
} from '../../utils/accountMovement'
import {
  getIncomeExpenseAccounts,
  getMovementDestinationAccounts,
  getMovementFieldLabels,
  getMovementSourceAccounts,
  getOperationalAccounts,
  putDefaultAccountFirst,
} from '../../utils/transactionAccountSelection'
import {
  getAvailableBalance,
  getBalanceWarningMessage,
  shouldWarnInsufficientBalance,
  validateTransactionForm,
} from '../../utils/transactionValidation'

function notePlaceholderForType(type) {
  if (type === 'withdrawal') return 'e.g. ATM withdrawal'
  if (type === 'deposit') return 'e.g. Cash deposited at branch'
  if (type === 'credit_card_payment') return 'e.g. Monthly card bill payment'
  if (type === 'transfer') return 'e.g. Monthly savings move'
  if (type === 'income') return 'e.g. Monthly salary'
  if (type === 'expense') return 'e.g. Groceries'
  return 'Add a note (optional)'
}

export default function TransactionForm({
  onSubmit,
  editing,
  onCancel,
  onDelete,
  error = '',
  /** Optional starting values, applied once per `id` (used by the Add and Transfer links). */
  prefill,
}) {
  const { formatCurrency } = useFormatCurrency()
  const { accounts: savedAccounts } = useAccounts()
  const { incomeCategories, expenseCategories, incomeGroups, expenseGroups } =
    useCategories()
  const { preferences, loading: settingsLoading } = useSettings()
  const accounts = useMemo(
    () => putDefaultAccountFirst(savedAccounts, preferences?.defaultAccountId),
    [savedAccounts, preferences?.defaultAccountId],
  )

  const formDateOptions = useMemo(
    () => ({
      defaultTransactionDateToday:
        preferences?.defaultTransactionDateToday ?? true,
    }),
    [preferences?.defaultTransactionDateToday],
  )

  const [form, setForm] = useState(() => ({
    ...buildInitialForm(
      accounts,
      editing,
      incomeCategories,
      expenseCategories,
      formDateOptions,
    ),
    ...prefill?.form,
  }))
  const [errors, setErrors] = useState({})
  const [warnings, setWarnings] = useState([])
  const [balanceWarningOpen, setBalanceWarningOpen] = useState(false)
  const [pendingSubmit, setPendingSubmit] = useState(null)
  const [saving, setSaving] = useState(false)
  const lastPrefillIdRef = useRef(prefill?.id ?? null)

  useEffect(() => {
    if (editing || settingsLoading || !preferences) return
    setForm((prev) => {
      if (prev.type) return prev
      const nextDate = preferences.defaultTransactionDateToday
        ? dayjs().format('YYYY-MM-DD')
        : ''
      if (prev.date === nextDate) return prev
      return { ...prev, date: nextDate }
    })
  }, [editing, settingsLoading, preferences])

  const hasType = Boolean(form.type)
  const isMovement = isAccountMovementType(form.type)
  const movementLabels = isMovement ? getMovementFieldLabels(form.type) : null

  const operationalAccounts = useMemo(
    () => getOperationalAccounts(accounts),
    [accounts],
  )

  const incomeExpenseAccounts = useMemo(
    () => getIncomeExpenseAccounts(accounts),
    [accounts],
  )

  const sourceAccountOptions = useMemo(() => {
    if (isMovement) return getMovementSourceAccounts(form.type, accounts)
    return incomeExpenseAccounts
  }, [isMovement, form.type, accounts, incomeExpenseAccounts])

  const destinationAccountOptions = useMemo(
    () =>
      isMovement ? getMovementDestinationAccounts(form.type, accounts) : [],
    [isMovement, form.type, accounts],
  )

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.id === form.accountId),
    [accounts, form.accountId],
  )

  const sourceAccount = useMemo(
    () => accounts.find((a) => a.id === form.sourceAccountId),
    [accounts, form.sourceAccountId],
  )

  const destinationAccount = useMemo(
    () => accounts.find((a) => a.id === form.destinationAccountId),
    [accounts, form.destinationAccountId],
  )

  useEffect(() => {
    if (
      editing ||
      !form.type ||
      form.groupId ||
      form.categoryId ||
      isAccountMovementType(form.type)
    ) {
      return
    }
    const def = defaultGroupAndCategoryForType(
      form.type,
      incomeCategories,
      expenseCategories,
    )
    if (!def.categoryId) return
    // Categories load async after first paint; fill default once type is chosen.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional sync when lists populate
    setForm((prev) => ({
      ...prev,
      groupId: def.groupId,
      categoryId: def.categoryId,
    }))
  }, [
    editing,
    form.type,
    form.groupId,
    form.categoryId,
    incomeCategories,
    expenseCategories,
  ])

  useEffect(() => {
    if (editing) return
    if (!prefill?.id) return
    if (lastPrefillIdRef.current === prefill.id) return
    lastPrefillIdRef.current = prefill.id

    setForm((prev) => ({
      ...buildInitialForm(
        accounts,
        null,
        incomeCategories,
        expenseCategories,
        formDateOptions,
      ),
      ...prev,
      ...prefill.form,
    }))
    setErrors({})
    setWarnings([])
    setPendingSubmit(null)
    setBalanceWarningOpen(false)
  }, [
    prefill,
    editing,
    accounts,
    incomeCategories,
    expenseCategories,
    formDateOptions,
  ])

  const balanceCheckAccount = isMovement ? sourceAccount : selectedAccount

  const categoryOptions = useMemo(() => {
    if (form.type === 'income') return incomeCategories
    if (form.type === 'expense') return expenseCategories
    return []
  }, [form.type, incomeCategories, expenseCategories])

  const groupOptions = useMemo(() => {
    if (form.type === 'income') return incomeGroups
    if (form.type === 'expense') return expenseGroups
    return []
  }, [form.type, incomeGroups, expenseGroups])

  const filteredCategoryOptions = useMemo(() => {
    if (!form.groupId) return categoryOptions
    return categoryOptions.filter((c) => (c.groupId ?? '') === form.groupId)
  }, [categoryOptions, form.groupId])

  const movementPreview = useMemo(() => {
    if (!isMovement || !sourceAccount) return null
    const amount = parseAmountValue(form.amount) ?? 0
    const available = getAvailableBalance(sourceAccount, editing, {
      role: 'source',
    })
    const after = amount > 0 ? available - amount : available
    return { available, after }
  }, [isMovement, sourceAccount, form.amount, editing])

  const movementPairReady = useMemo(() => {
    if (!isMovement) return true
    const sources = getMovementSourceAccounts(form.type, accounts)
    const destinations = getMovementDestinationAccounts(form.type, accounts)
    return sources.some((s) => destinations.some((d) => d.id !== s.id))
  }, [isMovement, form.type, accounts])

  const handleChange = (e) => {
    const { name, value } = e.target
    setErrors((prev) => ({ ...prev, [name]: undefined }))
    setWarnings([])

    if (name === 'type') {
      if (isAccountMovementType(value)) {
        const { sourceId, destinationId } = defaultMovementAccounts(
          value,
          accounts,
        )
        setForm((prev) => ({
          ...prev,
          type: value,
          categoryId: '',
          sourceAccountId: sourceId,
          destinationAccountId: destinationId,
        }))
        return
      }

      setForm((prev) => ({
        ...prev,
        type: value,
        // Accounts may still have been loading when the form was first built.
        accountId: prev.accountId || incomeExpenseAccounts[0]?.id || '',
        groupId: value
          ? defaultGroupAndCategoryForType(
              value,
              incomeCategories,
              expenseCategories,
            ).groupId
          : '',
        categoryId: value
          ? defaultGroupAndCategoryForType(
              value,
              incomeCategories,
              expenseCategories,
            ).categoryId
          : '',
      }))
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

    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const submitPayload = (amount) => {
    if (isMovement) {
      return {
        amount,
        type: form.type,
        note: form.note.trim(),
        date: form.date,
        sourceAccountId: form.sourceAccountId,
        destinationAccountId: form.destinationAccountId,
      }
    }

    return {
      amount,
      type: form.type,
      categoryId: form.categoryId,
      note: form.note.trim(),
      date: form.date,
      accountId: form.accountId,
    }
  }

  const finalizeSubmit = async (payload) => {
    if (saving) return
    setSaving(true)
    // The page closes the form once saved; if saving failed it stays as typed.
    await onSubmit(payload)
    setSaving(false)

  }

  const handleSubmit = (e) => {
    e.preventDefault()

    const validationForm = isMovement
      ? {
          ...form,
          _sourceAccount: sourceAccount,
          _destAccount: destinationAccount,
        }
      : form

    const result = validateTransactionForm(validationForm)
    if (!result.valid) {
      setErrors(result.errors)
      return
    }

    setWarnings(result.warnings ?? [])

    const payload = submitPayload(result.amount)
    const needsWarning = shouldWarnInsufficientBalance({
      type: form.type,
      amount: result.amount,
      account: balanceCheckAccount,
      editingTransaction: editing,
    })

    const allowNegative = preferences?.allowNegativeBalances ?? true
    const showNegativeWarning = preferences?.showNegativeBalanceWarning ?? true

    if (needsWarning) {
      if (!allowNegative) {
        setErrors({
          amount: getBalanceWarningMessage(
            balanceCheckAccount,
            result.amount,
            editing,
            form.type,
          ),
        })
        return
      }
      if (showNegativeWarning) {
        setPendingSubmit(payload)
        setBalanceWarningOpen(true)
        return
      }
    }

    void finalizeSubmit(payload)
  }

  const handleConfirmNegativeBalance = () => {
    if (pendingSubmit) {
      void finalizeSubmit(pendingSubmit)
    }
    setPendingSubmit(null)
    setBalanceWarningOpen(false)
  }

  const handleCancelWarning = () => {
    setPendingSubmit(null)
    setBalanceWarningOpen(false)
  }

  const deleteButton = onDelete ? (
    <Button
      type='button'
      variant='ghost'
      onClick={onDelete}
      className='text-error! sm:ml-auto'
    >
      <Trash2 className='h-4 w-4' aria-hidden />
      Delete
    </Button>
  ) : null

  if (editing && isInvestmentTransactionType(editing.type)) {
    return (
      <>
        <p className='text-sm text-on-surface-variant'>
          This transaction is linked to a holding and can&apos;t be edited here.
          Open{' '}
          <Link
            to={`/investments?edit=${editing.investmentId ?? editing.destinationAccountId}`}
            className='font-medium text-secondary hover:opacity-80'
          >
            investment details
          </Link>{' '}
          to update the holding, or delete this transaction to reverse the
          balance move.
        </p>
        <div className='mt-6 flex flex-wrap gap-2'>
          <Button type='button' variant='secondary' onClick={onCancel}>
            Close
          </Button>
          {deleteButton}
        </div>
      </>
    )
  }

  if (operationalAccounts.length === 0) {
    return (
      <p className='text-sm text-on-surface-variant'>
        No bank, cash, or card accounts found for this profile.{' '}
        <Link
          to='/accounts'
          className='font-medium text-primary hover:opacity-80'
        >
          Add an account
        </Link>{' '}
        to record transactions.
      </p>
    )
  }

  let movementHint = ''
  if (isMovement && !movementPairReady) {
    movementHint =
      form.type === 'withdrawal'
        ? 'Withdrawals need a bank account and a cash or wallet account.'
        : form.type === 'deposit'
          ? 'Deposits need a cash or wallet account and a bank account.'
          : form.type === 'credit_card_payment'
            ? 'Credit card payments need a bank account and a credit card account.'
            : 'Transfers need at least two accounts.'
  }

  const warningDetail = balanceCheckAccount
    ? `Available balance: ${formatCurrency(
        getAvailableBalance(
          balanceCheckAccount,
          editing,
          isMovement ? { role: 'source' } : {},
        ),
      )}`
    : undefined

  const arrowTone =
    form.type === 'withdrawal'
      ? 'bg-warning/10 text-warning'
      : form.type === 'deposit'
        ? 'bg-secondary/10 text-secondary'
        : form.type === 'credit_card_payment'
          ? 'bg-secondary/10 text-secondary'
          : 'bg-secondary/10 text-secondary'

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className='flex flex-col'
      >
        <TransactionTypeSelector
          value={form.type}
          onChange={handleChange}
          error={errors.type}
        />

        {movementHint ? (
          <p className='rounded-lg bg-surface-container px-4 py-3 text-sm text-on-surface-variant'>
            {movementHint}{' '}
            <Link
              to='/accounts'
              className='font-medium text-primary hover:opacity-80'
            >
              Add another account
            </Link>{' '}
            to move money between them.
          </p>
        ) : null}

        {hasType && !movementHint && (
          <FormRevealSection key={form.type}>
            {form.type === 'income' && (
              <IncomeTransactionForm
                form={form}
                errors={errors}
                onChange={handleChange}
                accounts={incomeExpenseAccounts}
                groupOptions={groupOptions}
                categoryOptions={filteredCategoryOptions}
                selectedAccount={selectedAccount}
                editing={editing}
              />
            )}

            {form.type === 'expense' && (
              <ExpenseTransactionForm
                form={form}
                errors={errors}
                onChange={handleChange}
                accounts={incomeExpenseAccounts}
                groupOptions={groupOptions}
                categoryOptions={filteredCategoryOptions}
                selectedAccount={selectedAccount}
                editing={editing}
              />
            )}

            {isMovement && (
              <MovementTransactionForm
                type={form.type}
                movementLabels={movementLabels}
                sourceAccountOptions={sourceAccountOptions}
                destinationAccountOptions={destinationAccountOptions}
                form={form}
                errors={errors}
                onChange={handleChange}
                sourceAccount={sourceAccount}
                destinationAccount={destinationAccount}
                movementPreview={movementPreview}
                arrowTone={arrowTone}
                warnings={warnings}
              />
            )}

            <TransactionCommonFields
              form={form}
              errors={errors}
              onChange={handleChange}
              notePlaceholder={notePlaceholderForType(form.type)}
            />

            {error ? (
              <p
                role='alert'
                className='rounded-lg bg-error-container px-4 py-3 text-sm text-on-error-container'
              >
                {error}
              </p>
            ) : null}

            <div className='flex flex-wrap gap-2 pt-2'>
              <Button type='submit' disabled={saving}>
                {saving
                  ? 'Saving…'
                  : editing
                    ? 'Save changes'
                    : 'Save transaction'}
              </Button>
              <Button type='button' variant='secondary' onClick={onCancel}>
                Cancel
              </Button>
              {deleteButton}
            </div>
          </FormRevealSection>
        )}
      </form>

      <ConfirmDialog
        open={balanceWarningOpen}
        title={
          isMovement
            ? form.type === 'withdrawal'
              ? 'Low bank balance'
              : form.type === 'credit_card_payment'
                ? 'Low bank balance'
                : 'Low source balance'
            : 'Insufficient balance'
        }
        message={
          balanceCheckAccount
            ? getBalanceWarningMessage(
                balanceCheckAccount,
                pendingSubmit?.amount,
                editing,
                form.type,
              )
            : 'This account does not have enough balance.'
        }
        detail={isMovement ? warningDetail : undefined}
        cancelLabel='Cancel'
        confirmLabel='Continue anyway'
        onConfirm={handleConfirmNegativeBalance}
        onCancel={handleCancelWarning}
      />
    </>
  )
}
