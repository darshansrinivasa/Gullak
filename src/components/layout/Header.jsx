/**
 * Page header shown at the top of each main content area.
 */
export default function Header({ title, description, action }) {
  return (
    <div className='mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 md:mb-6'>
      <div className='min-w-0 grow basis-40'>
        <h1 className='text-headline-page text-on-surface'>{title}</h1>
        {description && (
          <p className='mt-0.5 text-[13px] text-on-surface-variant'>
            {description}
          </p>
        )}
      </div>
      {action && <div className='min-w-0 max-w-full'>{action}</div>}
    </div>
  )
}
