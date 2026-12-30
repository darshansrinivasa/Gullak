export default function Input({ label, id, className = '', ...props }) {
  const inputId = id || props.name

  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className='kl-label'>
          {label}
        </label>
      )}
      <input id={inputId} className='kl-input' {...props} />
    </div>
  )
}
