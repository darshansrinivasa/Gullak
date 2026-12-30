import Chip from '../ui/Chip'
import SearchField from '../ui/SearchField'
import { ACCOUNT_SORT_OPTIONS } from '../../utils/accountFilters'

export default function AccountFilters({
  search,
  onSearchChange,
  sections,
  section,
  onSectionChange,
  sort,
  onSortChange,
}) {
  return (
    <div className='mb-6 flex flex-wrap items-center gap-2'>
      <SearchField
        label='Search accounts'
        value={search}
        onChange={onSearchChange}
        className='w-full md:w-auto md:flex-1 lg:w-64 lg:flex-none'
      />
      {sections.length > 1 ? (
        <div
          role='group'
          aria-label='Account type'
          className='flex min-w-0 gap-2 overflow-x-auto max-lg:order-last max-lg:w-full'
        >
          <Chip active={!section} onClick={() => onSectionChange('')}>
            All
          </Chip>
          {sections.map((s) => (
            <Chip
              key={s.key}
              active={section === s.key}
              onClick={() => onSectionChange(s.key)}
            >
              {s.label}
            </Chip>
          ))}
        </div>
      ) : null}
      <label className='ml-auto flex items-center gap-2 text-[13px] text-on-surface-variant max-md:hidden'>
        Sort
        <select
          value={sort}
          onChange={(e) => onSortChange(e.target.value)}
          className='kl-control px-3'
        >
          {ACCOUNT_SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
