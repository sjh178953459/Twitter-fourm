import http from './http'

import type {
  User,
  UserProfileUpdatePayload,
} from '@/types'

// 修改当前登录用户的头像 / 个人主页背景图
export async function updateCurrentUserApi(
  payload: UserProfileUpdatePayload,
): Promise<User> {
  const response = await http.patch<User>('/users/me', payload)
  return response.data
}
