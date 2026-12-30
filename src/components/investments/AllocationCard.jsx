import DashboardCard from '../dashboard/DashboardCard'

/** How the portfolio is split. `parts` are { key, label, amount, color }. */
export default function AllocationCard({ parts, format, className = '' }) {
  const total = parts.reduce((sum, p) => sum + p.amount, 0)
  const percent = (amount) => (total > 0 ? (amount / total) * 100 : 0)

  return (
    <DashboardCard title='Allocation by type' className={className}>
      <div className='flex h-3 gap-0.5 overflow-hidden rounded-full' aria-hidden>
        {parts.map((p) => (
          <span
            key={p.key}
            style={{ width: `${percent(p.amount)}%`, backgroundColor: p.color }}
          />
        ))}
      </div>
      <ul className='mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2'>
        {parts.map((p) => (
          <li key={p.key} className='flex items-center gap-2 text-[13px]'>
            <span
              className='h-2.5 w-2.5 shrink-0 rounded-full'
              style={{ backgroundColor: p.color }}
              aria-hidden
            />
            <span className='min-w-0 flex-1 truncate text-on-surface'>
              {p.label}
            </span>
            <span className='shrink-0 text-xs tabular-nums text-on-surface-variant'>
              {format(p.amount)} · {Math.round(percent(p.amount))}%
            </span>
          </li>
        ))}
      </ul>
    </DashboardCard>
  )
}
