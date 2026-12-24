import { del, get, post, put } from '@/utils/request'
import type { PageResult } from '@/types/api'

export interface DishItem {
  id: number
  name: string
  coverUrl: string
  status: number
  shopCount: number
  shopNames: string[]
  createdAt: string
  updatedAt: string
}

export interface DishQuery {
  page: number
  pageSize: number
  keyword?: string
  status?: number
}

export interface DishPayload {
  name: string
  coverUrl: string
  status: number
}

export interface DishCreatePayload extends DishPayload {
  shopId: number
  grouponUrl: string
}

/** 点单菜品分页查询 */
export function fetchDishes(params: DishQuery): Promise<PageResult<DishItem>> {
  return get<PageResult<DishItem>>('/admin/dishes', { ...params })
}

/** 新增菜品（同名自动归入并关联店铺） */
export function createDish(payload: DishCreatePayload): Promise<DishItem> {
  return post<DishItem>('/admin/dishes', payload)
}

/** 编辑菜品 */
export function updateDish(id: number, payload: DishPayload): Promise<DishItem> {
  return put<DishItem>(`/admin/dishes/${id}`, payload)
}

/** 菜品上架 / 下架 */
export function updateDishStatus(id: number, status: number): Promise<void> {
  return put<void>(`/admin/dishes/${id}/status`, { status })
}

/** 删除菜品（逻辑删除） */
export function deleteDish(id: number): Promise<void> {
  return del<void>(`/admin/dishes/${id}`)
}