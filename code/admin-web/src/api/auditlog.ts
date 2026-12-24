import { get } from '@/utils/request'
import type { PageResult } from '@/types/api'

export interface OperationLogItem {
  id: number
  adminId: number | null
  adminName: string
  module: string
  action: string
  targetType: string | null
  targetId: number | null
  result: number
  detail: Record<string, unknown> | string | null
  ip: string | null
  createdAt: string
}

export interface OperationLogQuery {
  page: number
  pageSize: number
  adminId?: number
  module?: string
  action?: string
  from?: string
  to?: string
}

/** 操作日志分页查询（只读） */
export function fetchOperationLogs(params: OperationLogQuery): Promise<PageResult<OperationLogItem>> {
  return get<PageResult<OperationLogItem>>('/admin/logs', { ...params })
}