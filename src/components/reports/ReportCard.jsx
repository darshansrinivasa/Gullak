/** Titled report card with an optional sentence below and figure on the right. */
export default function ReportCard({
  title,
  description,
  value,
  valueTone = 'text-on-surface',
  className = '',
  children,
}) {
  return (
    <section
      aria-label={title}
      className={`kl-card min-w-0 sm:p-6 ${className}`}
    >
      <header className='mb-4'>
        <div className='flex flex-wrap items-baseline justify-between gap-x-4'>
          <h2 className='text-[17px] font-bold tracking-tight text-on-surface'>
            {title}
          </h2>
          {value ? (
            <p className={`text-[17px] font-bold tabular-nums ${valueTone}`}>
              {value}
            </p>
          ) : null}
        </div>
        {description ? (
          <p className='mt-1 text-[13px] text-on-surface-variant'>
            {description}
          </p>
        ) : null}
      </header>
      {children}
    </section>
  )
}

export function ReportEmpty({ children }) {
  return (
    <p className='py-8 text-center text-sm text-on-surface-variant'>
      {children}
    </p>
  )
}
