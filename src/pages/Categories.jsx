import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, Pencil, Plus } from 'lucide-react'
import AddButton from '../components/layout/AddButton'
import Header from '../components/layout/Header'
import { CategorySheet, GroupSheet } from '../components/settings/CategorySheet'
import Chip from '../components/ui/Chip'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyCard from '../components/ui/EmptyCard'
import ErrorNote from '../components/ui/ErrorNote'
import SearchField from '../components/ui/SearchField'
import { useCategories } from '../context/CategoryContext'
import { useCurrentUser } from '../context/CurrentUserContext'
import { useDataRefresh } from '../context/DataRefreshContext'
import {
  createCategory,
  createCategoryGroup,
  deactivateCategoryGroup,
  moveCategoryToGroup,
  renameCategory,
  renameCategoryGroup,
  setCategoryActive,
} from '../services/categoryApi'
import { buildCategoryGroupView } from '../utils/categoryFilters'

export default function Categories() {
  const { currentUser } = useCurrentUser()
  const userId = currentUser?.id
  const {
    allCategories: categories,
    groups,
    loading,
    error,
    refreshCategories,
  } = useCategories()
  const { notifyDataChanged } = useDataRefresh()

  const [type, setType] = useState('expense')
  const [search, setSearch] = useState('')
  // One dialog at a time: { kind, id }. For 'add-category', id is the group.
  const [dialog, setDialog] = useState(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const views = useMemo(() => {
    const byGroup = new Map()
    for (const c of categories) {
      byGroup.set(c.groupId, [...(byGroup.get(c.groupId) ?? []), c])
    }
    for (const list of byGroup.values()) {
      list.sort((a, b) => a.name.localeCompare(b.name))
    }
    return buildCategoryGroupView(groups, byGroup, { type, query: search })
  }, [categories, groups, type, search])

  const typeGroups = groups.filter((g) => g.type === type && g.isActive)
  const category = categories.find((c) => c.id === dialog?.id)
  const group = groups.find((g) => g.id === dialog?.id)

  const open = (kind, id = null) => {
    setFormError('')
    setDialog({ kind, id })
  }
  const close = () => setDialog(null)

  const run = async (action) => {
    setSaving(true)
    setFormError('')
    try {
      await action()
      close()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save')
    } finally {
      setSaving(false)
    }
    // Also after a failure, because an earlier step may have been saved.
    await refreshCategories()
    notifyDataChanged()
  }

  const saveCategory = (values) =>
    run(async () => {
      if (!category) {
        await createCategory({
          userId,
          type,
          groupId: values.groupId,
          name: values.name,
        })
        return
      }
      const categoryId = category.id
      if (values.name !== category.name) {
        await renameCategory({ userId, categoryId, name: values.name })
      }
      if (values.groupId !== category.groupId) {
        await moveCategoryToGroup({
          userId,
          categoryId,
          groupId: values.groupId,
        })
      }
      if (values.isActive !== category.isActive) {
        await setCategoryActive({
          userId,
          categoryId,
          isActive: values.isActive,
        })
      }
    })

  return (
    <>
      <Link
        to='/settings'
        className='-mt-2 mb-2 inline-flex items-center gap-1 rounded py-2 text-[13px] font-semibold text-primary hover:opacity-80'
      >
        <ChevronLeft className='h-4 w-4' aria-hidden />
        Settings
      </Link>
      <Header
        title='Categories'
        description='Select a category to rename, move or hide it'
        action={<AddButton what='group' onClick={() => open('add-group')} />}
      />

      <ErrorNote>{error}</ErrorNote>

      <div className='mb-4 flex flex-wrap gap-2 md:mb-6'>
        <Chip active={type === 'expense'} onClick={() => setType('expense')}>
          Expenses
        </Chip>
        <Chip active={type === 'income'} onClick={() => setType('income')}>
          Income
        </Chip>
        <SearchField
          label='Search categories'
          value={search}
          onChange={setSearch}
          className='w-full sm:ml-auto sm:w-64'
        />
      </div>

      {views.length === 0 ? (
        loading ? (
          <p className='text-sm text-on-surface-variant'>Loading categories…</p>
        ) : (
          <EmptyCard
            title={search ? 'No categories match your search' : 'No groups yet'}
          />
        )
      ) : (
        <div className='grid items-start gap-3 lg:grid-cols-2 lg:gap-4 xl:gap-6'>
          {views.map((view) => (
            <section
              key={view.group.id}
              aria-label={view.group.name}
              className='kl-card'
            >
              <header className='mb-3 flex items-center justify-between gap-3'>
                <h2 className='min-w-0 truncate text-[15px] font-bold text-on-surface'>
                  {view.group.name}
                </h2>
                <button
                  type='button'
                  aria-label={`Edit group ${view.group.name}`}
                  onClick={() => open('group', view.group.id)}
                  className='-my-2 -mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                >
                  <Pencil className='h-4 w-4' aria-hidden />
                </button>
              </header>
              <div className='flex flex-wrap gap-2'>
                {view.categories.map((c) => (
                  <button
                    key={c.id}
                    type='button'
                    onClick={() => open('category', c.id)}
                    className={`min-h-9 rounded-full border px-3.5 text-[13px] transition-colors hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary max-md:min-h-11 ${
                      c.isActive
                        ? 'border-outline text-on-surface'
                        : 'border-dashed border-outline text-on-surface-variant'
                    }`}
                  >
                    {c.name}
                    {c.isActive ? '' : ' (hidden)'}
                  </button>
                ))}
                <button
                  type='button'
                  aria-label={`Add category to ${view.group.name}`}
                  onClick={() => open('add-category', view.group.id)}
                  className='inline-flex min-h-9 items-center gap-1 rounded-full px-3 text-[13px] font-semibold text-primary hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary max-md:min-h-11'
                >
                  <Plus className='h-3.5 w-3.5' aria-hidden />
                  Add
                </button>
              </div>
            </section>
          ))}
        </div>
      )}

      {dialog?.kind === 'add-category' ||
      (dialog?.kind === 'category' && category) ? (
        <CategorySheet
          category={category}
          groupId={dialog.id}
          groups={typeGroups}
          onSubmit={saveCategory}
          onClose={close}
          saving={saving}
          error={formError}
        />
      ) : null}

      {dialog?.kind === 'add-group' || (dialog?.kind === 'group' && group) ? (
        <GroupSheet
          group={group}
          onSubmit={(name) =>
            run(() =>
              group
                ? renameCategoryGroup({ userId, groupId: group.id, name })
                : createCategoryGroup({ userId, type, name }),
            )
          }
          onDelete={() => open('delete-group', group.id)}
          onClose={close}
          saving={saving}
          error={formError}
        />
      ) : null}

      <ConfirmDialog
        open={dialog?.kind === 'delete-group' && Boolean(group)}
        variant='danger'
        confirmVariant='destructive'
        title='Delete group?'
        message={`Delete "${group?.name}"? Its categories will no longer be offered for new transactions. Past transactions are kept.`}
        confirmLabel={saving ? 'Deleting…' : 'Delete group'}
        error={formError}
        onConfirm={() =>
          run(() => deactivateCategoryGroup({ userId, groupId: group.id }))
        }
        onCancel={() => open('group', group.id)}
      />
    </>
  )
}
