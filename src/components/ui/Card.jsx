/**
 * Card container — tonal layering surfaces.
 */
export default function Card({ children, className = '', ...props }) {
  return (
    <div className={`kl-card ${className}`} {...props}>
      {children}
    </div>
  )
}
