/** Label and help text on the left, one control on the right. */
export default function SettingsRow({
  label,
  description,
  htmlFor,
  inline = false,
  children,
}) {
  return (
    <div
      className={`flex gap-3 border-b border-outline-variant py-4 last:border-0 last:pb-0 ${
        inline
          ? 'items-center justify-between'
          : 'flex-col sm:flex-row sm:items-center sm:justify-between'
      }`}
    >
      <div className='min-w-0 flex-1'>
        <label
          htmlFor={htmlFor}
          className='block text-sm font-semibold text-on-surface'
        >
          {label}
        </label>
        {description ? (
          <p className='mt-0.5 text-xs text-on-surface-variant'>{description}</p>
        ) : null}
      </div>
      <div className={inline ? 'shrink-0' : 'sm:w-60 sm:shrink-0'}>
        {children}
      </div>
    </div>
  )
}
