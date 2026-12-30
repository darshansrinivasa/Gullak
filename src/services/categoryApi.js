import { fetchCategories, fetchCategoryGroups } from '../platform/web/financeReads.js'
import { writeCategory } from '../platform/web/financeWrites.js'

export async function fetchCategoriesByUserId(userId, options = {}) {
  return fetchCategories(userId, options)
}

export async function fetchCategoryGroupsByUserId(userId, options = {}) {
  return fetchCategoryGroups(userId, options)
}

export async function createCategoryGroup(payload) {
  return writeCategory({ ...payload, action: 'create_group' })
}

export async function renameCategoryGroup(payload) {
  return writeCategory({ ...payload, action: 'rename_group' })
}

export async function deactivateCategoryGroup(payload) {
  return writeCategory({ ...payload, action: 'deactivate_group' })
}

export async function createCategory(payload) {
  return writeCategory({ ...payload, action: 'create_category' })
}

export async function renameCategory(payload) {
  return writeCategory({ ...payload, action: 'rename_category' })
}

export async function setCategoryActive(payload) {
  return writeCategory({ ...payload, action: 'set_category_active' })
}

export async function moveCategoryToGroup(payload) {
  return writeCategory({ ...payload, action: 'move_category' })
}
