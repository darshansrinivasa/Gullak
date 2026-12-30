import Select from '../ui/Select'

/**
 * Category group → category pair (expense categories by default).
 * Reused by investments, budgets, and transactions.
 */
export default function CategoryGroupFields({
  groupId,
  categoryId,
  groupOptions = [],
  categoryOptions = [],
  onChange,
  errors = {},
  required = false,
  className = 'grid gap-4 sm:grid-cols-2',
}) {
  return (
    <div className={className}>
      <div>
        <Select
          label='Category group'
          name='groupId'
          value={groupId}
          onChange={onChange}
          required={required}
        >
          <option value=''>
            {groupOptions.length ? 'Select group' : 'Loading groups…'}
          </option>
          {groupOptions.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </Select>
        {errors.groupId && (
          <p className='mt-1 text-xs text-error'>{errors.groupId}</p>
        )}
      </div>

      <div>
        <Select
          label='Category'
          name='categoryId'
          value={categoryId}
          onChange={onChange}
          required={required}
          disabled={!groupId}
        >
          <option value='' disabled={required}>
            {!groupId
              ? 'Select a group first'
              : categoryOptions.length
                ? 'Select category'
                : 'No categories in this group'}
          </option>
          {categoryOptions.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        {errors.categoryId && (
          <p className='mt-1 text-xs text-error'>{errors.categoryId}</p>
        )}
      </div>
    </div>
  )
}
