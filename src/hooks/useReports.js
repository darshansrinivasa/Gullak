import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchReportsAnalytics } from '../services/reportApi'
import { toReportQueryPayload } from '../utils/reportFilters'
import { buildFinancialInsights } from '../utils/financialInsights'
import { useSettings } from '../context/SettingsContext.jsx'
import { useDataRefresh } from '../context/DataRefreshContext.jsx'

/**
 * Load reports analytics for the current filters.
 * Memoizes query payload and derived insights.
 */
export function useReports(userId, filters) {
  const { preferences } = useSettings()
  const { revision } = useDataRefresh()
  const preferredCurrency = preferences?.preferredCurrency ?? 'INR'
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const queryPayload = useMemo(() => toReportQueryPayload(filters), [filters])

  const reload = useCallback(async () => {
    if (!userId) {
      setData(null)
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const result = await fetchReportsAnalytics(userId, queryPayload)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [userId, queryPayload, revision])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load reports on filter/user change
    reload()
  }, [reload])

  const insights = useMemo(
    () => buildFinancialInsights(data, preferredCurrency),
    [data, preferredCurrency],
  )

  return { data, insights, loading, error, reload }
}
