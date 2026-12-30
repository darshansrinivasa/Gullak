/** Titled settings card. `action` sits beside the title for one-button cards. */
export default function SettingsCard({
  title,
  description,
  action,
  danger = false,
  children,
}) {
  return (
    <section
      aria-label={title}
      className={`kl-card sm:p-6 ${danger ? 'border-error/50!' : ''}`}
    >
      <div className='flex flex-wrap items-center justify-between gap-x-4 gap-y-3'>
        <div className='min-w-0'>
          <h2
            className={`text-[17px] font-bold tracking-tight ${danger ? 'text-error' : 'text-on-surface'}`}
          >
            {title}
          </h2>
          {description ? (
            <p className='mt-1 text-xs text-on-surface-variant'>{description}</p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
