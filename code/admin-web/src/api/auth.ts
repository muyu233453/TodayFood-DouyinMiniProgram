import { post } from '@/utils/request'

export interface LoginPayload {
  username: string
  password: string
}

export interface LoginResult {
  /** 后台账号 ID */
  id: number
  token: string
  displayName: string
  /** 1 超管，2 运营 */
  role: number
}

/** A1 后台登录接口 */
export function loginApi(payload: LoginPayload): Promise<LoginResult> {
  return post<LoginResult>('/admin/auth/login', payload)
}