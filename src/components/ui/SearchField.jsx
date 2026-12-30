import { Search, X } from 'lucide-react'

export default function SearchField({ label, value, onChange, className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <Search
        className='pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant'
        aria-hidden
      />
      <input
        type='text'
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`kl-control w-full text-ellipsis pl-10 ${value ? 'pr-10' : 'pr-3'}`}
      />
      {value ? (
        <button
          type='button'
          aria-label='Clear search'
          onClick={() => onChange('')}
          className='absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-on-surface-variant hover:text-on-surface'
        >
          <X className='h-4 w-4' aria-hidden />
        </button>
      ) : null}
    </div>
  )
}
