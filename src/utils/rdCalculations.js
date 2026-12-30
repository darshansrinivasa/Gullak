import dayjs from 'dayjs'

function toValidDay(dateLike) {
  if (!dateLike) return null
  const d = dayjs(dateLike).startOf('day')
  return d.isValid() ? d : null
}

function clampInt(n, min, max) {
  const v = Number.isFinite(Number(n)) ? Math.trunc(Number(n)) : 0
  return Math.min(max, Math.max(min, v))
}

export function computeRdTotals(
  { rdStartDate, rdMaturityDate, monthlyContribution },
  { now = dayjs() } = {},
) {
  const start = toValidDay(rdStartDate)
  const maturity = toValidDay(rdMaturityDate)
  const monthly = Number(monthlyContribution)

  const invalid =
    !start ||
    !maturity ||
    !Number.isFinite(monthly) ||
    monthly <= 0 ||
    maturity.isBefore(start)

  if (invalid) {
    return {
      isValid: false,
      totalMonths: 0,
      completedMonths: 0,
      remainingMonths: 0,
      currentInvestedAmount: 0,
      progressPercent: 0,
      remainingContribution: 0,
      startDate: start ? start.format('YYYY-MM-DD') : null,
      maturityDate: maturity ? maturity.format('YYYY-MM-DD') : null,
    }
  }

  const today = toValidDay(now) ?? dayjs().startOf('day')
  const totalMonthsRaw = maturity.diff(start, 'month')
  const totalMonths = Math.max(0, Math.trunc(totalMonthsRaw))

  const completedMonthsRaw = today.isBefore(start)
    ? 0
    : today.diff(start, 'month')
  const completedMonths = clampInt(completedMonthsRaw, 0, totalMonths)
  const remainingMonths = Math.max(0, totalMonths - completedMonths)

  const currentInvestedAmount = completedMonths * monthly
  const totalContribution = totalMonths * monthly
  const remainingContribution = Math.max(
    0,
    totalContribution - currentInvestedAmount,
  )
  const progressPercent =
    totalMonths > 0 ? Math.min(100, (completedMonths / totalMonths) * 100) : 0

  return {
    isValid: true,
    totalMonths,
    completedMonths,
    remainingMonths,
    currentInvestedAmount,
    progressPercent,
    remainingContribution,
    startDate: start.format('YYYY-MM-DD'),
    maturityDate: maturity.format('YYYY-MM-DD'),
  }
}

export function getRdCurrentInvestedAmount(meta, { now = dayjs() } = {}) {
  const { currentInvestedAmount } = computeRdTotals(
    {
      rdStartDate: meta?.rdStartDate,
      rdMaturityDate: meta?.rdMaturityDate,
      monthlyContribution: meta?.monthlyContribution,
    },
    { now },
  )
  return currentInvestedAmount
}
