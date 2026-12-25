import http from './http'

import type { Post, PostPayload } from '@/types'

// 获取动态列表；limit/offset 是后端的分页参数
export async function fetchPostsApi(
  params: { limit?: number; offset?: number } = {},
): Promise<Post[]> {
  const response = await http.get<Post[]>('/posts', { params })
  return response.data
}

// 发帖，成功后返回后端生成的完整帖子（含 id、作者、时间）
export async function createPostApi(payload: PostPayload): Promise<Post> {
  const response = await http.post<Post>('/posts', payload)
  return response.data
}

// 删除帖子，后端成功时返回 204，没有响应体
export async function deletePostApi(postId: number): Promise<void> {
  await http.delete(`/posts/${postId}`)
}
