import { get } from '@/utils/request'

export interface DashboardOverview {
  userCount: number
  shopCount: number
  dishCount: number
  tutorialCount: number
  pendingReviewCount: number
  recentLogs: Array<{
    id: number
    adminName: string
    module: string
    action: string
    createdAt: string
  }>
  pendingTutorials: Array<{
    id: number
    title: string
    authorName: string
    createdAt: string
  }>
}

/** 工作台概览 */
export function fetchDashboardOverview(): Promise<DashboardOverview> {
  return get<DashboardOverview>('/admin/dashboard/overview')
}