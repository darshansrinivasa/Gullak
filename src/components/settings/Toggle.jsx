/**
 * Accessible toggle switch for boolean preferences.
 */
export default function Toggle({
  id,
  checked,
  onChange,
  disabled = false,
  label,
}) {
  return (
    <label
      htmlFor={id}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ${
        checked ? 'bg-primary' : 'bg-outline'
      } ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
    >
      <input
        id={id}
        type='checkbox'
        className='peer sr-only'
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        aria-label={label}
      />
      <span
        className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-surface shadow-sm transition-transform duration-200 ${
          checked ? 'translate-x-5' : 'translate-x-0.5'
        }`}
        aria-hidden
      />
    </label>
  )
}
