/**
 * Helpers for investment overview sections and dashboard widgets.
 * Row shapes are stable for future sorting, filtering, and analytics columns.
 */

import { computeRdTotals } from './rdCalculations.js'
import {
  computeStockGainLoss,
  resolveStockCurrentValue,
  resolveStockInvestedAmount,
  resolveStockMarketPricePerShare,
} from './stockCalculations.js'

function baseRowFields(account) {
  return {
    id: account.id,
    goalId: account.goalId ?? null,
    goalName: account.goalName ?? null,
    includeInTotal: account.includeInTotal,
    accountType: account.accountType,
    investmentStatus: account.investmentStatus ?? 'active',
  }
}

export const OTHER_INVESTMENT_TYPES = [
  'crypto',
  'retirement',
  'other_investment',
  'emergency_fund',
]

export function getStockHoldings(investmentAccounts) {
  return investmentAccounts
    .filter((a) => a.accountType === 'stocks')
    .map((account) => {
      const meta = account.investmentDetails?.metadata ?? {}
      const investedAmount = resolveStockInvestedAmount(
        meta,
        account.currentBalance,
      )
      const currentMarketPrice = resolveStockMarketPricePerShare(meta)
      const currentValue = resolveStockCurrentValue(
        meta,
        account.currentBalance,
      )
      const { gainLoss, gainLossPercent } = computeStockGainLoss(
        investedAmount,
        currentValue,
      )

      return {
        ...baseRowFields(account),
        stockName: meta.stockName ?? account.accountName,
        platform: account.providerName,
        quantity: meta.quantity ?? null,
        investedAmount,
        averageBuyPrice: meta.averageBuyPrice ?? null,
        currentMarketPrice,
        currentValue,
        gainLoss,
        gainLossPercent,
        symbol: meta.stockSymbol ?? null,
        holdingStatus: meta.holdingStatus ?? null,
      }
    })
}

export function getFdHoldings(investmentAccounts) {
  return investmentAccounts
    .filter((a) => a.accountType === 'fd')
    .map((account) => {
      const meta = account.investmentDetails?.metadata ?? {}
      return {
        ...baseRowFields(account),
        name: account.accountName,
        bank: account.providerName,
        principal: meta.principalAmount ?? account.currentBalance,
        maturityDate: meta.fdMaturityDate,
        startDate: meta.fdStartDate,
        expectedMaturity: meta.expectedMaturityAmount,
        isLocked: meta.isLocked !== false,
      }
    })
}

export function getRdHoldings(investmentAccounts) {
  return investmentAccounts
    .filter((a) => a.accountType === 'rd')
    .map((account) => {
      const meta = account.investmentDetails?.metadata ?? {}
      const rd = computeRdTotals({
        rdStartDate: meta.rdStartDate,
        rdMaturityDate: meta.rdMaturityDate,
        monthlyContribution: meta.monthlyContribution,
      })
      return {
        ...baseRowFields(account),
        name: account.accountName,
        bank: account.providerName,
        monthlyContribution: meta.monthlyContribution,
        maturityDate: meta.rdMaturityDate,
        startDate: meta.rdStartDate,
        expectedMaturity: meta.expectedMaturityAmount ?? account.currentBalance,
        totalMonths: rd.totalMonths,
        completedMonths: rd.completedMonths,
        remainingMonths: rd.remainingMonths,
        currentInvestedAmount: rd.currentInvestedAmount,
        progressPercent: rd.progressPercent,
        remainingContribution: rd.remainingContribution,
        balance: account.currentBalance,
      }
    })
}

export function getGoldHoldings(investmentAccounts) {
  return investmentAccounts
    .filter((a) => a.accountType === 'gold')
    .map((account) => {
      const meta = account.investmentDetails?.metadata ?? {}
      return {
        ...baseRowFields(account),
        name: account.accountName,
        provider: account.providerName,
        balance: account.currentBalance,
        quantity: meta.quantity ?? null,
      }
    })
}

export function getMutualFundHoldings(investmentAccounts) {
  return investmentAccounts
    .filter((a) => a.accountType === 'mutual_fund')
    .map((account) => ({
      ...baseRowFields(account),
      name: account.accountName,
      provider: account.providerName,
      balance: account.currentBalance,
    }))
}

export function getOtherInvestmentHoldings(investmentAccounts) {
  return investmentAccounts
    .filter((a) => OTHER_INVESTMENT_TYPES.includes(a.accountType))
    .map((account) => ({
      ...baseRowFields(account),
      name: account.accountName,
      provider: account.providerName,
      balance: account.currentBalance,
    }))
}

export function groupInvestmentOverview(investmentAccounts) {
  return {
    stocks: getStockHoldings(investmentAccounts),
    fd: getFdHoldings(investmentAccounts),
    rd: getRdHoldings(investmentAccounts),
    gold: getGoldHoldings(investmentAccounts),
    mutualFunds: getMutualFundHoldings(investmentAccounts),
    other: getOtherInvestmentHoldings(investmentAccounts),
  }
}
