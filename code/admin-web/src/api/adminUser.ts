import { get, post, put } from '@/utils/request'
import type { PageResult } from '@/types/api'

export interface AdminUserItem {
  id: number
  username: string
  displayName: string
  role: number
  status: number
  lastLoginAt: string | null
  createdAt: string
}

export interface AdminUserQuery {
  page: number
  pageSize: number
  keyword?: string
  status?: number
}

export interface AdminUserCreatePayload {
  username: string
  password: string
  displayName: string
  role: number
}

export interface AdminUserUpdatePayload {
  displayName: string
  role: number
}

/** 后台账号分页查询 */
export function fetchAdminUsers(params: AdminUserQuery): Promise<PageResult<AdminUserItem>> {
  return get<PageResult<AdminUserItem>>('/admin/admin-users', { ...params })
}

/** 新增后台账号 */
export function createAdminUser(payload: AdminUserCreatePayload): Promise<AdminUserItem> {
  return post<AdminUserItem>('/admin/admin-users', payload)
}

/** 编辑后台账号 */
export function updateAdminUser(id: number, payload: AdminUserUpdatePayload): Promise<AdminUserItem> {
  return put<AdminUserItem>(`/admin/admin-users/${id}`, payload)
}

/** 启用 / 停用后台账号 */
export function updateAdminUserStatus(id: number, status: number): Promise<void> {
  return put<void>(`/admin/admin-users/${id}/status`, { status })
}

/** 重置后台账号密码 */
export function resetAdminUserPassword(id: number, password: string): Promise<void> {
  return put<void>(`/admin/admin-users/${id}/password`, { password })
}