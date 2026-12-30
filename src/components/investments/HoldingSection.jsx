import { describeHolding } from '../../utils/holdingDisplay'
import ProgressBar from '../ui/ProgressBar'

/** All holdings of one type. Selecting a row opens its details. */
export default function HoldingSection({
  id,
  sectionKey,
  label,
  total,
  rows,
  accountById,
  format,
  onSelect,
}) {
  return (
    <section id={id} aria-label={label} className='kl-card scroll-mt-20 sm:p-6'>
      <header className='flex items-baseline justify-between gap-3 border-b border-outline-variant pb-4'>
        <h2 className='text-[17px] font-bold tracking-tight text-on-surface'>
          {label}
        </h2>
        <p className='text-[15px] font-bold tabular-nums text-secondary'>
          {format(total)}
        </p>
      </header>
      <ul>
        {rows.map((row) => {
          const holding = describeHolding(
            row,
            sectionKey,
            accountById.get(row.id),
            format,
          )
          const detail = [
            ...holding.detail,
            row.includeInTotal ? null : 'Not in net worth',
          ].filter(Boolean)
          return (
            <li
              key={row.id}
              className='border-b border-outline-variant last:border-0'
            >
              <button
                type='button'
                onClick={() => onSelect(row.id)}
                className='flex w-full items-center justify-between gap-4 rounded py-3 text-left hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
              >
                <span className='min-w-0 flex-1'>
                  <span className='block truncate text-sm font-semibold text-on-surface'>
                    {holding.name}
                  </span>
                  <span className='mt-0.5 block text-xs tabular-nums text-on-surface-variant'>
                    {detail.join(' · ')}
                  </span>
                  {holding.progress ? (
                    <span className='mt-2 flex items-center gap-2 text-xs text-on-surface-variant'>
                      <ProgressBar
                        label={`${holding.name} instalments paid`}
                        percent={holding.progress.percent}
                        className='h-1.5! w-20 shrink-0'
                      />
                      {holding.progress.text}
                    </span>
                  ) : null}
                </span>
                <span className='shrink-0 text-right tabular-nums'>
                  <span className='block text-sm font-semibold text-on-surface'>
                    {holding.value}
                  </span>
                  {holding.note ? (
                    <span
                      className={`mt-0.5 block text-xs ${holding.tone ?? 'text-on-surface-variant'}`}
                    >
                      {holding.note}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
