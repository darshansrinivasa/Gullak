import { useCallback, useEffect, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { fetchNetWorthHistory } from '../services/netWorthApi'
import { useDataRefresh } from '../context/DataRefreshContext.jsx'

function toDateRange(months) {
  const end = dayjs()
  const start = end.subtract(Math.max(1, months), 'month').startOf('day')
  return {
    startDate: start.format('YYYY-MM-DD'),
    endDate: end.format('YYYY-MM-DD'),
  }
}

export function useNetWorthHistory(userId, months) {
  const { revision } = useDataRefresh()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const range = useMemo(() => toDateRange(months), [months])

  const reload = useCallback(async () => {
    if (!userId) {
      setData(null)
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const rows = await fetchNetWorthHistory(userId, range)
      setData(rows)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load net worth')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [userId, range, revision])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load history on filter/user change
    reload()
  }, [reload])

  return { data, loading, error, reload }
}
