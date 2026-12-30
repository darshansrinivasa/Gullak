import { Link } from 'react-router-dom'

/** Titled card with an optional "View all" link. */
export default function DashboardCard({
  title,
  to,
  linkLabel = 'View all',
  aside,
  children,
  className = '',
}) {
  return (
    <section
      aria-label={title}
      className={`kl-card flex min-w-0 flex-col sm:p-6 ${className}`}
    >
      <header className='mb-4 flex items-center justify-between gap-3'>
        <h2 className='text-[17px] font-bold leading-6 tracking-tight text-on-surface'>
          {title}
        </h2>
        {aside}
        {to ? (
          <Link
            to={to}
            aria-label={`${linkLabel}: ${title}`}
            className='-my-2 shrink-0 rounded py-2 text-[13px] font-semibold text-primary hover:opacity-80'
          >
            {linkLabel}
          </Link>
        ) : null}
      </header>
      {children}
    </section>
  )
}

export function CardEmpty({ children, to, action }) {
  return (
    <div className='flex flex-1 flex-col items-center justify-center gap-3 py-6 text-center'>
      <p className='max-w-xs text-sm text-on-surface-variant'>{children}</p>
      {to ? (
        <Link
          to={to}
          className='inline-flex h-10 items-center rounded-full border border-outline px-4 text-sm font-semibold text-on-surface transition-colors hover:bg-surface-container'
        >
          {action}
        </Link>
      ) : null}
    </div>
  )
}
