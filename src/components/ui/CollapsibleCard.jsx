import { ChevronDown } from 'lucide-react'

/** Card for secondary content, closed until the user opens it. */
export default function CollapsibleCard({ title, aside, children, className = '' }) {
  return (
    <details className={`kl-card group p-0! ${className}`}>
      <summary className='flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-[20px] px-5 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:px-6 [&::-webkit-details-marker]:hidden'>
        <h2 className='min-w-0 flex-1 text-[17px] font-bold tracking-tight text-on-surface-variant'>
          {title}
        </h2>
        {aside}
        <ChevronDown
          className='h-5 w-5 shrink-0 text-on-surface-variant transition-transform group-open:rotate-180'
          aria-hidden
        />
      </summary>
      <div className='px-5 pb-5 sm:px-6'>{children}</div>
    </details>
  )
}
