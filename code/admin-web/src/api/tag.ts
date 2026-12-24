import { get, post } from '@/utils/request'

export interface TagItem {
  id: number
  name: string
}

/** 启用标签列表 */
export function fetchTags(): Promise<TagItem[]> {
  return get<TagItem[]>('/admin/tags')
}

/** 新建标签（同名自动复用） */
export function createTag(name: string): Promise<TagItem> {
  return post<TagItem>('/admin/tags', { name })
}