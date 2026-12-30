import { resolveProviderLabel } from '../data/investmentProviders.js'
import {
  buildStockPayloadFromForm,
  computeStockInvestedTotal,
  resolveStockMarketPricePerShare,
} from './stockCalculations.js'

/**
 * Derive account display name and balance from type-specific form values.
 */
export function buildInvestmentAccountPayload(
  accountType,
  form,
  liquidAccounts,
) {
  const includeInTotal = form.includeInTotal ?? true
  const notes = form.notes?.trim() ?? ''

  if (accountType === 'stocks') {
    const providerName = form.providerName.trim()
    const stockName = form.stockName.trim()
    const { currentBalance, investmentDetails } = buildStockPayloadFromForm({
      ...form,
      stockName,
    })

    return {
      accountName: stockName,
      providerName,
      accountType,
      currentBalance,
      includeInTotal,
      notes,
      goalId: form.goalId?.trim() || null,
      categoryId: form.categoryId?.trim() || null,
      investmentDetails: {
        ...investmentDetails,
        linkedBankAccountId: form.linkedBankAccountId || null,
      },
    }
  }

  if (accountType === 'fd') {
    const principalAmount = Number(form.principalAmount)
    const bank = liquidAccounts.find((a) => a.id === form.linkedBankAccountId)
    const providerName = bank?.accountName ?? ''

    return {
      accountName: form.accountName?.trim() || `FD — ${providerName}`,
      providerName,
      accountType,
      currentBalance: principalAmount,
      includeInTotal,
      notes,
      goalId: form.goalId?.trim() || null,
      categoryId: form.categoryId?.trim() || null,
      investmentDetails: {
        detailType: 'fd',
        linkedBankAccountId: form.linkedBankAccountId,
        metadata: {
          fdStartDate: form.fdStartDate,
          fdMaturityDate: form.fdMaturityDate,
          principalAmount,
          interestRate: form.interestRate ? Number(form.interestRate) : null,
          expectedMaturityAmount: form.expectedMaturityAmount
            ? Number(form.expectedMaturityAmount)
            : null,
          fdNumber: form.fdNumber?.trim() || null,
          isLocked: true,
        },
      },
    }
  }

  if (accountType === 'rd') {
    const bank = liquidAccounts.find((a) => a.id === form.linkedBankAccountId)
    const providerName = bank?.accountName ?? ''
    const expectedMaturity = form.expectedMaturityAmount
      ? Number(form.expectedMaturityAmount)
      : 0

    return {
      accountName: form.accountName?.trim() || `RD — ${providerName}`,
      providerName,
      accountType,
      currentBalance: expectedMaturity,
      includeInTotal,
      notes,
      goalId: form.goalId?.trim() || null,
      categoryId: form.categoryId?.trim() || null,
      investmentDetails: {
        detailType: 'rd',
        linkedBankAccountId: form.linkedBankAccountId,
        metadata: {
          rdStartDate: form.rdStartDate,
          rdMaturityDate: form.rdMaturityDate,
          monthlyContribution: Number(form.monthlyContribution),
          expectedMaturityAmount: form.expectedMaturityAmount
            ? Number(form.expectedMaturityAmount)
            : null,
          interestRate: form.interestRate ? Number(form.interestRate) : null,
        },
      },
    }
  }

  const providerName =
    resolveProviderLabel(accountType, form.providerName, liquidAccounts) ||
    form.providerName?.trim() ||
    ''

  return {
    accountName: form.accountName.trim(),
    providerName,
    accountType,
    currentBalance: Number(form.currentBalance),
    includeInTotal,
    notes,
    goalId: form.goalId?.trim() || null,
    categoryId: form.categoryId?.trim() || null,
    investmentDetails: form.linkedBankAccountId
      ? {
          detailType: accountType,
          linkedBankAccountId: form.linkedBankAccountId,
          metadata: {},
        }
      : null,
  }
}

export function formStateFromAccount(account) {
  const type = account.accountType
  const details = account.investmentDetails
  const meta = details?.metadata ?? {}

  const base = {
    accountType: type,
    includeInTotal: account.includeInTotal ?? true,
    notes: account.notes ?? '',
    providerName: account.providerName ?? '',
    linkedBankAccountId: details?.linkedBankAccountId ?? '',
    goalId: account.goalId ?? '',
    groupId: '',
    categoryId: account.categoryId ?? '',
  }

  if (type === 'stocks' && details) {
    const autoInvested = computeStockInvestedTotal(
      meta.quantity,
      meta.averageBuyPrice,
    )
    const storedInvested = meta.totalInvested
    const totalInvested =
      storedInvested != null && storedInvested !== ''
        ? storedInvested
        : autoInvested

    const marketPrice = resolveStockMarketPricePerShare(meta)

    return {
      ...base,
      stockName: meta.stockName ?? account.accountName,
      stockSymbol: meta.stockSymbol ?? '',
      quantity: String(meta.quantity ?? ''),
      averageBuyPrice: String(meta.averageBuyPrice ?? ''),
      totalInvested: String(totalInvested ?? ''),
      investmentDate: meta.investmentDate ?? '',
      currentMarketPrice: marketPrice != null ? String(marketPrice) : '',
    }
  }

  if (type === 'fd' && details) {
    return {
      ...base,
      accountName: account.accountName,
      linkedBankAccountId: details.linkedBankAccountId ?? '',
      fdStartDate: meta.fdStartDate ?? '',
      fdMaturityDate: meta.fdMaturityDate ?? '',
      principalAmount: String(meta.principalAmount ?? account.currentBalance),
      interestRate: meta.interestRate != null ? String(meta.interestRate) : '',
      expectedMaturityAmount:
        meta.expectedMaturityAmount != null
          ? String(meta.expectedMaturityAmount)
          : '',
      fdNumber: meta.fdNumber ?? '',
    }
  }

  if (type === 'rd' && details) {
    return {
      ...base,
      accountName: account.accountName,
      linkedBankAccountId: details.linkedBankAccountId ?? '',
      rdStartDate: meta.rdStartDate ?? '',
      rdMaturityDate: meta.rdMaturityDate ?? '',
      monthlyContribution: String(meta.monthlyContribution ?? ''),
      expectedMaturityAmount:
        meta.expectedMaturityAmount != null
          ? String(meta.expectedMaturityAmount)
          : '',
      interestRate: meta.interestRate != null ? String(meta.interestRate) : '',
    }
  }

  return {
    ...base,
    accountName: account.accountName,
    currentBalance: String(account.currentBalance ?? 0),
  }
}
