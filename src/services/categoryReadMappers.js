export function mapCategoryFromSupabase(row) {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    type: row.type,
    icon: row.icon ?? '',
    color: row.color ?? '',
    groupName: row.group_name ?? '',
    groupId: row.group_id ?? null,
    isSystem: Boolean(row.is_system),
    isActive: row.is_active == null ? true : Boolean(row.is_active),
    createdAt: row.created_at,
  }
}

export function mapCategoryGroupFromSupabase(row) {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    name: row.name,
    isSystem: Boolean(row.is_system),
    isActive: row.is_active == null ? true : Boolean(row.is_active),
    createdAt: row.created_at,
  }
}
