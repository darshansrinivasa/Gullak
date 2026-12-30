/** Label and value pairs. Rows without a value are left out. */
export default function Facts({ rows, className = '' }) {
  return (
    <dl className={`divide-y divide-outline-variant text-sm ${className}`}>
      {rows
        .filter(([, value]) => value != null && value !== '' && value !== false)
        .map(([label, value], index) => (
          <div key={`${label}-${index}`} className='flex justify-between gap-4 py-2.5'>
            <dt className='text-on-surface-variant'>{label}</dt>
            <dd className='min-w-0 break-words text-right font-medium tabular-nums text-on-surface'>
              {value}
            </dd>
          </div>
        ))}
    </dl>
  )
}
