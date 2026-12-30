import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'

import {
  createCommentApi,
  deleteCommentApi,
  fetchCommentsApi,
  likeCommentApi,
  unlikeCommentApi,
} from '@/api/comments'
import { updateProfile } from '@/features/auth/authSlice'
import type { Comment } from '@/types'
import { getApiErrorMessage } from '@/utils/apiError'

interface CommentsState {
  postId: number | null
  items: Comment[]
  loading: boolean
  submitting: boolean
  likingCommentIds: number[]
  fetchError: string | null
  error: string | null
}

const initialState: CommentsState = {
  postId: null,
  items: [],
  loading: false,
  submitting: false,
  likingCommentIds: [],
  fetchError: null,
  error: null,
}

export const fetchComments = createAsyncThunk<
  Comment[],
  number,
  { rejectValue: string }
>('comments/fetchComments', async (postId, { rejectWithValue }) => {
  try {
    return await fetchCommentsApi(postId)
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error))
  }
})

export const createComment = createAsyncThunk<
  Comment,
  { postId: number; content: string },
  { rejectValue: string }
>(
  'comments/createComment',
  async ({ postId, content }, { rejectWithValue }) => {
    try {
      return await createCommentApi(postId, { content })
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error))
    }
  },
)

export const deleteComment = createAsyncThunk<
  number,
  { postId: number; commentId: number },
  { rejectValue: string }
>(
  'comments/deleteComment',
  async ({ postId, commentId }, { rejectWithValue }) => {
    try {
      await deleteCommentApi(postId, commentId)
      return commentId
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error))
    }
  },
)

export const toggleCommentLike = createAsyncThunk<
  Comment,
  { postId: number; commentId: number; liked: boolean },
  { rejectValue: string }
>(
  'comments/toggleCommentLike',
  async ({ postId, commentId, liked }, { rejectWithValue }) => {
    try {
      return liked
        ? await likeCommentApi(postId, commentId)
        : await unlikeCommentApi(postId, commentId)
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error))
    }
  },
)

const commentsSlice = createSlice({
  name: 'comments',
  initialState,
  reducers: {
    clearCommentsError(state) {
      state.fetchError = null
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // ---------- 加载评论 ----------
      .addCase(fetchComments.pending, (state, action) => {
        state.loading = true
        state.fetchError = null
        state.error = null

        // 切换到另一条帖子时清空旧评论，避免旧内容短暂闪现
        if (state.postId !== action.meta.arg) {
          state.postId = action.meta.arg
          state.items = []
        }
      })
      .addCase(fetchComments.fulfilled, (state, action) => {
        if (state.postId !== action.meta.arg) {
          return
        }

        state.loading = false
        state.items = action.payload
      })
      .addCase(fetchComments.rejected, (state, action) => {
        if (state.postId !== action.meta.arg) {
          return
        }

        state.loading = false
        state.fetchError = action.payload ?? '加载评论失败'
      })

      // ---------- 发表评论 ----------
      .addCase(createComment.pending, (state) => {
        state.submitting = true
        state.error = null
      })
      .addCase(createComment.fulfilled, (state, action) => {
        state.submitting = false

        if (state.postId === action.meta.arg.postId) {
          state.items.push(action.payload)
        }
      })
      .addCase(createComment.rejected, (state, action) => {
        state.submitting = false
        state.error = action.payload ?? '发表评论失败'
      })

      // ---------- 删除评论 ----------
      .addCase(deleteComment.pending, (state) => {
        state.error = null
      })
      .addCase(deleteComment.fulfilled, (state, action) => {
        if (state.postId !== action.meta.arg.postId) {
          return
        }

        state.items = state.items.filter(
          (comment) => comment.id !== action.payload,
        )
      })
      .addCase(deleteComment.rejected, (state, action) => {
        if (state.postId !== action.meta.arg.postId) {
          return
        }

        state.error = action.payload ?? '删除评论失败'
      })

      // ---------- 评论点赞 / 取消点赞 ----------
      .addCase(toggleCommentLike.pending, (state, action) => {
        state.error = null
        if (
          !state.likingCommentIds.includes(action.meta.arg.commentId)
        ) {
          state.likingCommentIds.push(action.meta.arg.commentId)
        }
      })
      .addCase(toggleCommentLike.fulfilled, (state, action) => {
        state.likingCommentIds = state.likingCommentIds.filter(
          (commentId) => commentId !== action.meta.arg.commentId,
        )

        const index = state.items.findIndex(
          (comment) => comment.id === action.payload.id,
        )
        if (index !== -1) {
          state.items[index] = action.payload
        }
      })
      .addCase(toggleCommentLike.rejected, (state, action) => {
        state.likingCommentIds = state.likingCommentIds.filter(
          (commentId) => commentId !== action.meta.arg.commentId,
        )
        state.error = action.payload ?? '评论点赞失败'
      })

      // ---------- 头像修改后同步评论中的作者头像 ----------
      .addCase(updateProfile.fulfilled, (state, action) => {
        const { id, avatar_url, display_name } = action.payload
        for (const comment of state.items) {
          if (comment.author.id === id) {
            comment.author.avatar_url = avatar_url
            comment.author.display_name = display_name
          }
        }
      })
  },
})

export const { clearCommentsError } = commentsSlice.actions
export default commentsSlice.reducer
