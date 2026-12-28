import http from './http'

import type { Comment, CommentPayload } from '@/types'

export async function fetchCommentsApi(postId: number): Promise<Comment[]> {
  const response = await http.get<Comment[]>(`/posts/${postId}/comments`)
  return response.data
}

export async function createCommentApi(
  postId: number,
  payload: CommentPayload,
): Promise<Comment> {
  const response = await http.post<Comment>(
    `/posts/${postId}/comments`,
    payload,
  )
  return response.data
}

export async function deleteCommentApi(
  postId: number,
  commentId: number,
): Promise<void> {
  await http.delete(`/posts/${postId}/comments/${commentId}`)
}

export async function likeCommentApi(
  postId: number,
  commentId: number,
): Promise<Comment> {
  const response = await http.post<Comment>(
    `/posts/${postId}/comments/${commentId}/like`,
  )
  return response.data
}

export async function unlikeCommentApi(
  postId: number,
  commentId: number,
): Promise<Comment> {
  const response = await http.delete<Comment>(
    `/posts/${postId}/comments/${commentId}/like`,
  )
  return response.data
}
