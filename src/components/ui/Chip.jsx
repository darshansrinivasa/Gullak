export default function Chip({ active, onClick, children }) {
  return (
    <button
      type='button'
      aria-pressed={active}
      onClick={onClick}
      className={`h-11 shrink-0 rounded-full border px-4 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary md:h-10 ${
        active
          ? 'border-primary-container bg-primary-container text-on-primary-container'
          : 'border-outline-variant text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
      }`}
    >
      {children}
    </button>
  )
}
