import { post } from '@/utils/request'

export interface UploadResult {
  url: string
  objectKey: string
}

/** 上传图片到 MinIO，返回可访问地址 */
export function uploadImage(
  file: File,
  scene: 'shop_cover' | 'dish_cover' | 'tutorial_cover'
): Promise<UploadResult> {
  const form = new FormData()
  form.append('file', file)
  form.append('scene', scene)
  return post<UploadResult>('/admin/files/upload', form, { timeout: 60000 })
}

/** 上传教程视频到 MinIO，支持上报进度 */
export function uploadVideo(file: File, onProgress?: (percent: number) => void): Promise<UploadResult> {
  const form = new FormData()
  form.append('file', file)
  form.append('scene', 'tutorial_video')
  return post<UploadResult>('/admin/files/upload', form, {
    timeout: 600000,
    onUploadProgress: (event) => {
      if (onProgress && event.total) {
        onProgress(Math.round((event.loaded / event.total) * 100))
      }
    }
  })
}