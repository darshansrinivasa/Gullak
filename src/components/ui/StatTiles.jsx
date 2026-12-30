/**
 * Three headline numbers side by side. On phones each tile uses the short
 * label and value and drops the detail, so all three still fit in one row.
 */
export default function StatTiles({ label, items }) {
  return (
    <section
      aria-label={label}
      className='mb-4 grid grid-cols-3 gap-2 sm:gap-4 md:mb-6 xl:gap-6'
    >
      {items.map((item) => (
        <div
          key={item.label}
          className='kl-card min-w-0 max-sm:rounded-2xl max-sm:p-3 sm:px-6'
        >
          <p className='text-xs font-medium text-on-surface-variant sm:text-[13px]'>
            <span className='sm:hidden'>{item.shortLabel ?? item.label}</span>
            <span className='max-sm:hidden'>{item.label}</span>
          </p>
          <p
            className={`mt-1 break-words text-sm font-bold tracking-tight tabular-nums sm:text-xl lg:text-[26px] lg:leading-8 ${item.tone ?? 'text-on-surface'}`}
          >
            <span className='sm:hidden'>{item.shortValue ?? item.value}</span>
            <span className='max-sm:hidden'>{item.value}</span>
          </p>
          {item.detail ? (
            <p
              className={`mt-1 text-xs max-sm:hidden ${item.detailTone ?? 'text-on-surface-variant'}`}
            >
              {item.detail}
            </p>
          ) : null}
        </div>
      ))}
    </section>
  )
}
