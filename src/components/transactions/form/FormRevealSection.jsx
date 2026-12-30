export default function FormRevealSection({ children, className = '' }) {
  return (
    <div
      className={`form-reveal space-y-6 border-t border-outline-variant/80 pt-6 ${className}`}
    >
      {children}
    </div>
  )
}
