import dayjs from 'dayjs'

/** Hover box for the dashboard charts. Uses the page's formatter so hidden amounts stay hidden. */
export default function ChartTip({ active, payload, money, names, titleKey }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  const title =
    titleKey === 'date' ? dayjs(row.date).format('D MMM YYYY') : row[titleKey]

  return (
    <div className='rounded-lg border border-outline bg-surface-container px-3 py-2 text-xs text-on-surface shadow-kl-lg'>
      {title ? <p className='mb-1 text-on-surface-variant'>{title}</p> : null}
      {payload.map((item) => (
        <p key={item.dataKey} className='flex justify-between gap-4'>
          <span>{names?.[item.dataKey] ?? item.name}</span>
          <span className='font-semibold tabular-nums'>
            {money.whole(item.value)}
          </span>
        </p>
      ))}
    </div>
  )
}
