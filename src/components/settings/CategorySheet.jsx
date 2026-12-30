import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import Button from '../ui/Button'
import ErrorNote from '../ui/ErrorNote'
import Input from '../ui/Input'
import Select from '../ui/Select'
import Sheet from '../ui/Sheet'
import Toggle from './Toggle'

/** Add or edit a category. `groups` are the ones it can belong to. */
export function CategorySheet({
  category,
  groupId: startGroupId,
  groups,
  onSubmit,
  onClose,
  saving,
  error,
}) {
  const [name, setName] = useState(category?.name ?? '')
  const [groupId, setGroupId] = useState(category?.groupId ?? startGroupId)
  const [isActive, setIsActive] = useState(category?.isActive ?? true)

  return (
    <Sheet title={category ? 'Edit category' : 'Add category'} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit({ name: name.trim(), groupId, isActive })
        }}
        className='grid gap-4'
      >
        <Input
          label='Name'
          name='category-name'
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder='e.g. Pharmacy'
          required
        />
        <Select
          label='Group'
          name='category-group'
          value={groupId}
          onChange={(e) => setGroupId(e.target.value)}
        >
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </Select>
        {category ? (
          <div className='flex items-center justify-between gap-4 rounded-lg bg-surface-container px-4 py-3'>
            <div>
              <p className='text-sm font-medium text-on-surface'>In use</p>
              <p className='text-xs text-on-surface-variant'>
                Turn off to hide it from new transactions. Past ones keep it.
              </p>
            </div>
            <Toggle
              id='category-active'
              label='In use'
              checked={isActive}
              onChange={setIsActive}
            />
          </div>
        ) : null}
        <ErrorNote className=''>{error}</ErrorNote>
        <div>
          <Button
            type='submit'
            disabled={saving || !name.trim()}
            className='h-11'
          >
            {saving ? 'Saving…' : category ? 'Save changes' : 'Add category'}
          </Button>
        </div>
      </form>
    </Sheet>
  )
}

export function GroupSheet({ group, onSubmit, onDelete, onClose, saving, error }) {
  const [name, setName] = useState(group?.name ?? '')

  return (
    <Sheet title={group ? 'Edit group' : 'Add group'} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit(name.trim())
        }}
        className='grid gap-4'
      >
        <Input
          label='Name'
          name='group-name'
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder='e.g. Healthcare'
          required
        />
        <ErrorNote className=''>{error}</ErrorNote>
        <div className='flex flex-wrap gap-2'>
          <Button
            type='submit'
            disabled={saving || !name.trim()}
            className='h-11'
          >
            {saving ? 'Saving…' : group ? 'Save changes' : 'Add group'}
          </Button>
          {group ? (
            <Button
              variant='ghost'
              onClick={onDelete}
              disabled={saving}
              className='ml-auto h-11 text-error!'
            >
              <Trash2 className='h-4 w-4' aria-hidden />
              Delete group
            </Button>
          ) : null}
        </div>
      </form>
    </Sheet>
  )
}
