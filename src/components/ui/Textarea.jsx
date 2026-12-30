export default function Textarea({
  label,
  id,
  className = '',
  rows = 3,
  ...props
}) {
  const inputId = id || props.name

  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className='kl-label'>
          {label}
        </label>
      )}
      <textarea id={inputId} className='kl-input' rows={rows} {...props} />
    </div>
  )
}
