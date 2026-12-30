/** Row of small figures: two per row on phones, up to four on wide screens. */
export default function ReportStats({ items }) {
  const shown = items.filter(Boolean)
  return (
    <div
      className={`grid grid-cols-2 gap-3 md:gap-4 xl:gap-6 ${shown.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}
    >
      {shown.map((item) => (
        <div
          key={item.label}
          className={`kl-card min-w-0 max-sm:p-4 ${shown.length % 2 ? 'max-lg:last:col-span-2' : ''}`}
        >
          <p className='text-[13px] font-medium text-on-surface-variant'>
            {item.label}
          </p>
          <p
            className={`mt-1 break-words text-lg font-bold tracking-tight tabular-nums sm:text-xl ${item.tone ?? 'text-on-surface'}`}
          >
            {item.value}
          </p>
          {item.detail ? (
            <p className='mt-1 text-xs text-on-surface-variant'>{item.detail}</p>
          ) : null}
        </div>
      ))}
    </div>
  )
}
