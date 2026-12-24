import { get, post } from '@/utils/request'
import type { PageResult } from '@/types/api'
import type { TutorialItem } from '@/api/tutorial'

export interface ReviewQuery {
  page: number
  pageSize: number
  status?: number
}

/** 审核列表：默认待审核 */
export function fetchReviews(params: ReviewQuery): Promise<PageResult<TutorialItem>> {
  return get<PageResult<TutorialItem>>('/admin/reviews', { ...params })
}

/** 审核通过 */
export function approveReview(tutorialId: number): Promise<void> {
  return post<void>(`/admin/reviews/${tutorialId}/approve`)
}

/** 审核驳回 */
export function rejectReview(tutorialId: number, reason: string): Promise<void> {
  return post<void>(`/admin/reviews/${tutorialId}/reject`, { reason })
}

/** 下架教程 */
export function offlineReview(tutorialId: number, reason: string): Promise<void> {
  return post<void>(`/admin/reviews/${tutorialId}/offline`, { reason })
}