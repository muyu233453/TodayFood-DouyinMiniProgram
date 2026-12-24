import { get, put } from '@/utils/request'
import type { PageResult } from '@/types/api'

export interface AppUserItem {
  id: number
  nickname: string
  openId: string | null
  avatarCode: string | null
  avatarUrl: string | null
  status: number
  banReason: string | null
  bannedAt: string | null
  firstAuthorizedAt: string
  lastLoginAt: string | null
  createdAt: string
}

export interface AppUserQuery {
  page: number
  pageSize: number
  keyword?: string
  status?: number
}

/** 用户端账号分页查询 */
export function fetchAppUsers(params: AppUserQuery): Promise<PageResult<AppUserItem>> {
  return get<PageResult<AppUserItem>>('/admin/users', { ...params })
}

/** 封禁用户 */
export function banAppUser(id: number, reason: string): Promise<void> {
  return put<void>(`/admin/users/${id}/ban`, { reason })
}

/** 解封用户 */
export function unbanAppUser(id: number): Promise<void> {
  return put<void>(`/admin/users/${id}/unban`)
}