import dayjs from 'dayjs'

function parseDate(value) {
  if (!value) return null
  const d = dayjs(value)
  return d.isValid() ? d : null
}

function requirePositiveNumber(value, label) {
  const num = Number(value)
  if (value === '' || Number.isNaN(num) || num <= 0) {
    return `${label} must be greater than zero`
  }
  return null
}

function validateDateRange(start, end, labels) {
  const startDate = parseDate(start)
  const endDate = parseDate(end)
  if (!startDate) return `${labels.start} is required`
  if (!endDate) return `${labels.end} is required`
  if (!endDate.isAfter(startDate)) {
    return `${labels.end} must be after ${labels.start.toLowerCase()}`
  }
  return null
}

export function validateInvestmentForm(accountType, form) {
  if (!accountType) return 'Select an investment type'

  if (accountType === 'stocks') {
    if (!form.stockName?.trim()) return 'Stock name is required'
    const qtyError = requirePositiveNumber(form.quantity, 'Quantity')
    if (qtyError) return qtyError
    const investedError = requirePositiveNumber(
      form.totalInvested,
      'Total invested amount',
    )
    if (investedError) return investedError
    const avgError = requirePositiveNumber(
      form.averageBuyPrice,
      'Average buy price',
    )
    if (avgError) return avgError
    if (!form.providerName?.trim()) return 'Select a platform'
    if (!form.linkedBankAccountId) return 'Select a funding account'
    return null
  }

  if (accountType === 'fd') {
    if (!form.linkedBankAccountId) return 'Select a linked bank account'
    const principalError = requirePositiveNumber(
      form.principalAmount,
      'Principal amount',
    )
    if (principalError) return principalError
    return validateDateRange(form.fdStartDate, form.fdMaturityDate, {
      start: 'FD start date',
      end: 'FD maturity date',
    })
  }

  if (accountType === 'rd') {
    if (!form.linkedBankAccountId) return 'Select a linked bank account'
    const monthlyError = requirePositiveNumber(
      form.monthlyContribution,
      'Monthly contribution',
    )
    if (monthlyError) return monthlyError
    return validateDateRange(form.rdStartDate, form.rdMaturityDate, {
      start: 'RD start date',
      end: 'RD maturity date',
    })
  }

  if (!form.accountName?.trim()) return 'Investment name is required'
  const balance = Number(form.currentBalance)
  if (form.currentBalance === '' || Number.isNaN(balance) || balance < 0) {
    return 'Enter a valid balance'
  }
  if (balance > 0 && !form.linkedBankAccountId) {
    return 'Select a funding account'
  }
  return null
}
