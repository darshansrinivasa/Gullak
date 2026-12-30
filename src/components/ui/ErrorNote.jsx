export default function ErrorNote({ children, className = 'mb-4' }) {
  if (!children) return null
  return (
    <p
      role='alert'
      className={`rounded-lg border border-error/30 bg-error-container px-4 py-3 text-sm text-on-error-container ${className}`}
    >
      {children}
    </p>
  )
}
