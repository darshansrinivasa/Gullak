/** Shown in place of a list that has nothing in it yet, or no search results. */
export default function EmptyCard({ icon: Icon, title, text, children }) {
  return (
    <div className='kl-card flex flex-col items-center justify-center px-6 py-14 text-center'>
      {Icon ? (
        <Icon className='mb-3 h-10 w-10 text-on-surface-variant' aria-hidden />
      ) : null}
      <p className='text-sm font-semibold text-on-surface'>{title}</p>
      {text ? (
        <p className='mt-1 max-w-md text-sm text-on-surface-variant'>{text}</p>
      ) : null}
      {children ? <div className='mt-4'>{children}</div> : null}
    </div>
  )
}
