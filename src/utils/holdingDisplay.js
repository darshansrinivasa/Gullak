import { getAccountTypeLabel } from '../data/accountTypes'
import { formatDate, formatGainPercent } from './format'
import { HOLDING_STATUS } from './stockCalculations'
import { INVESTMENT_STATUS_LABELS } from '../data/investmentStatus'

const has = (value) => value != null && value !== ''

/** "+₹31,900 (+14.8%)" */
export function gainText(amount, percent, format) {
  const sign = amount > 0 ? '+' : amount < 0 ? '−' : ''
  const rate = formatGainPercent(percent).replace('-', '−')
  return `${sign}${format(Math.abs(amount))} (${rate})`
}

/**
 * What to show for one holding, from its overview row. Only stocks store what
 * was paid for them, so only stocks can show a gain.
 */
export function describeHolding(row, sectionKey, account, format) {
  const money = (value) => (has(value) ? format(value) : null)
  const date = (value) => (value ? formatDate(value) : null)
  const provider = account?.providerName || null
  const expected = account?.investmentDetails?.metadata?.expectedMaturityAmount
  const matures = row.maturityDate ? `Matures ${date(row.maturityDate)}` : null
  const common = [
    ['Goal', row.goalName],
    [
      'Status',
      row.investmentStatus === 'active'
        ? null
        : INVESTMENT_STATUS_LABELS[row.investmentStatus],
    ],
  ]

  if (sectionKey === 'stocks') {
    const gain = Number(row.gainLoss) || 0
    const noLongerHeld = row.holdingStatus === HOLDING_STATUS.NO_LONGER_HELD
    const text = gainText(gain, row.gainLossPercent, format)
    const tone = gain > 0 ? 'text-success' : gain < 0 ? 'text-error' : undefined
    return {
      name: row.stockName,
      detail: [
        `Invested ${format(row.investedAmount)}`,
        noLongerHeld ? 'No longer held' : null,
      ],
      value: format(row.currentValue),
      note: text,
      tone,
      facts: [
        ['Gain or loss', text],
        ['Invested', money(row.investedAmount)],
        ['Quantity', has(row.quantity) ? row.quantity : null],
        ['Average buy price', money(row.averageBuyPrice)],
        ['Current price', money(row.currentMarketPrice)],
        ['Symbol', row.symbol],
        ['Broker', provider],
        ['Held', noLongerHeld ? 'No longer held' : null],
        ...common,
      ],
    }
  }

  if (sectionKey === 'fd') {
    return {
      name: row.name,
      detail: [`Principal ${format(row.principal)}`, matures],
      value: format(has(expected) ? expected : row.principal),
      note: has(expected) ? 'Maturity value' : 'Principal',
      facts: [
        ['Principal', money(row.principal)],
        ['Maturity value', money(expected)],
        ['Started', date(row.startDate)],
        ['Matures', date(row.maturityDate)],
        ['Bank', provider],
        ...common,
      ],
    }
  }

  if (sectionKey === 'rd') {
    return {
      name: row.name,
      detail: [`Paid in ${format(row.currentInvestedAmount)}`, matures],
      value: format(has(expected) ? expected : row.currentInvestedAmount),
      note: has(expected) ? 'Maturity value' : 'Paid in so far',
      progress:
        row.totalMonths > 0
          ? {
              percent: row.progressPercent,
              text: `${row.completedMonths} of ${row.totalMonths} instalments`,
            }
          : null,
      facts: [
        ['Paid in so far', money(row.currentInvestedAmount)],
        ['Every month', money(row.monthlyContribution)],
        ['Still to pay in', money(row.remainingContribution)],
        ['Maturity value', money(expected)],
        ['Started', date(row.startDate)],
        ['Matures', date(row.maturityDate)],
        ['Bank', provider],
        ...common,
      ],
    }
  }

  return {
    name: row.name,
    detail: [
      sectionKey === 'other' ? getAccountTypeLabel(row.accountType) : null,
      provider,
    ],
    value: format(row.balance),
    note: null,
    facts: [
      ['Quantity', has(row.quantity) ? row.quantity : null],
      ['Type', getAccountTypeLabel(row.accountType)],
      ['Held with', provider],
      ...common,
    ],
  }
}
