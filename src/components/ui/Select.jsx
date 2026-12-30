const selectClass =
  'kl-input disabled:cursor-not-allowed disabled:bg-surface-low disabled:text-on-surface-variant'

export default function Select({
  label,
  id,
  children,
  className = '',
  ...props
}) {
  const selectId = id || props.name

  return (
    <div className={className}>
      {label && (
        <label htmlFor={selectId} className='kl-label'>
          {label}
        </label>
      )}
      <select id={selectId} className={selectClass} {...props}>
        {children}
      </select>
    </div>
  )
}
