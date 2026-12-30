import dayjs from 'dayjs'

/**
 * Map net worth history rows to report chart shape.
 * @param {Array<{ snapshot_date: string, net_worth?: number }>} rows
 */
export function mapNetWorthHistoryRows(rows = []) {
  return rows.map((r) => ({
    snapshotDate: r.snapshot_date,
    netWorth: Number(r.net_worth ?? 0) || 0,
  }))
}

/**
 * Growth summary from ordered net worth history points.
 * @param {Array<{ snapshotDate: string, netWorth: number }>} history
 */
export function computeNetWorthGrowthSummary(history = []) {
  if (!history.length) {
    return {
      start: null,
      end: null,
      change: 0,
      changePercent: 0,
      days: 0,
    }
  }

  const start = history[0]
  const end = history[history.length - 1]
  const change = (end?.netWorth ?? 0) - (start?.netWorth ?? 0)
  const changePercent =
    (start?.netWorth ?? 0) !== 0 ? (change / start.netWorth) * 100 : 0

  const startD = dayjs(start.snapshotDate)
  const endD = dayjs(end.snapshotDate)
  const days = Math.max(0, endD.diff(startD, 'day'))

  return {
    start,
    end,
    change,
    changePercent,
    days,
  }
}
