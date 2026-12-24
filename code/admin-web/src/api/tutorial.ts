import { del, get, post, put } from '@/utils/request'
import type { PageResult } from '@/types/api'

export interface TutorialItem {
  id: number
  title: string
  coverUrl: string
  videoUrl: string
  cookingDishId: number
  dishName: string
  source: number
  status: number
  rejectReason: string | null
  offlineReason: string | null
  authorId: number | null
  authorName: string | null
  durationSeconds: number | null
  publishedAt: string | null
  reviewedAt: string | null
  createdAt: string
}

export interface TutorialQuery {
  page: number
  pageSize: number
  status?: number
  keyword?: string
}

export interface TutorialPayload {
  title: string
  videoUrl: string
  coverUrl: string
  dishName: string
}

/** 教程素材分页查询 */
export function fetchTutorials(params: TutorialQuery): Promise<PageResult<TutorialItem>> {
  return get<PageResult<TutorialItem>>('/admin/tutorials', { ...params })
}

/** 新增教程素材 */
export function createTutorial(payload: TutorialPayload): Promise<TutorialItem> {
  return post<TutorialItem>('/admin/tutorials', payload)
}

/** 编辑教程素材 */
export function updateTutorial(id: number, payload: TutorialPayload): Promise<TutorialItem> {
  return put<TutorialItem>(`/admin/tutorials/${id}`, payload)
}

/** 教程素材上线 / 下线 */
export function updateTutorialStatus(id: number, status: number, reason?: string): Promise<void> {
  return put<void>(`/admin/tutorials/${id}/status`, { status, reason })
}

/** 删除教程素材 */
export function deleteTutorial(id: number): Promise<void> {
  return del<void>(`/admin/tutorials/${id}`)
}