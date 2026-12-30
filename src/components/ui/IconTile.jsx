export default function IconTile({
  icon: Icon,
  className = 'bg-surface-container text-on-surface-variant',
}) {
  return (
    <span
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${className}`}
    >
      <Icon className='h-[18px] w-[18px]' aria-hidden />
    </span>
  )
}
