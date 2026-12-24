import { del, get, post, put } from '@/utils/request'
import type { PageResult } from '@/types/api'
import type { TagItem } from '@/api/tag'

export interface ShopItem {
  id: number
  name: string
  coverUrl: string
  categoryId: number
  categoryName: string
  regionId: number
  regionName: string
  address: string
  city: string | null
  longitude: number
  latitude: number
  grouponShopUrl: string | null
  status: number
  reviewStatus: number
  dishCount: number
  createdAt: string
  updatedAt: string
}

export interface ShopQuery {
  page: number
  pageSize: number
  keyword?: string
  status?: number
  city?: string
  reviewStatus?: number
}

export interface ShopPayload {
  name: string
  coverUrl: string
  address: string
  longitude: number
  latitude: number
  grouponShopUrl: string
  status: number
}

export interface ShopDishItem {
  id: number
  shopId: number
  dishId: number
  dishName: string
  dishCoverUrl: string | null
  grouponUrl: string
  status: number
  tags: TagItem[]
  createdAt: string
  updatedAt: string
}

/** 店铺分页查询 */
export function fetchShops(params: ShopQuery): Promise<PageResult<ShopItem>> {
  return get<PageResult<ShopItem>>('/admin/shops', { ...params })
}

/** 新增店铺 */
export function createShop(payload: ShopPayload): Promise<ShopItem> {
  return post<ShopItem>('/admin/shops', payload)
}

/** 编辑店铺 */
export function updateShop(id: number, payload: ShopPayload): Promise<ShopItem> {
  return put<ShopItem>(`/admin/shops/${id}`, payload)
}

/** 店铺上架 / 下架 */
export function updateShopStatus(id: number, status: number): Promise<void> {
  return put<void>(`/admin/shops/${id}/status`, { status })
}

/** 标记汇总池处理状态：0 未处理，1 已处理 */
export function updateShopReviewStatus(id: number, reviewStatus: number): Promise<void> {
  return put<void>(`/admin/shops/${id}/review-status`, { reviewStatus })
}

/** 删除店铺（逻辑删除） */
export function deleteShop(id: number): Promise<void> {
  return del<void>(`/admin/shops/${id}`)
}

/** 店铺菜品分页查询 */
export function fetchShopDishes(shopId: number, page: number, pageSize: number): Promise<PageResult<ShopDishItem>> {
  return get<PageResult<ShopDishItem>>(`/admin/shops/${shopId}/dishes`, { page, pageSize })
}

/** 店铺添加菜品 */
export function addShopDish(shopId: number, dishId: number, grouponUrl: string): Promise<ShopDishItem> {
  return post<ShopDishItem>(`/admin/shops/${shopId}/dishes`, { dishId, grouponUrl })
}

/** 编辑店铺菜品（链接 / 状态） */
export function updateShopDish(id: number, payload: { grouponUrl?: string; status?: number }): Promise<ShopDishItem> {
  return put<ShopDishItem>(`/admin/shop-dishes/${id}`, payload)
}

/** 移除店铺菜品 */
export function deleteShopDish(id: number): Promise<void> {
  return del<void>(`/admin/shop-dishes/${id}`)
}

/** 设置店铺菜品标签（覆盖） */
export function updateShopDishTags(id: number, tagIds: number[]): Promise<TagItem[]> {
  return put<TagItem[]>(`/admin/shop-dishes/${id}/tags`, { tagIds })
}