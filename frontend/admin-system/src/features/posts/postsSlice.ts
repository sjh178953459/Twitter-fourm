import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'

import {
  createPostApi,
  deletePostApi,
  fetchPostsApi,
} from '@/api/posts'
import type { Post, PostPayload } from '@/types'
import { getApiErrorMessage } from '@/utils/apiError'

interface PostsState {
  items: Post[]
  loading: boolean
  submitting: boolean
  error: string | null
}

const initialState: PostsState = {
  items: [],
  loading: false,
  submitting: false,
  error: null,
}

// 加载第一页动态
export const fetchPosts = createAsyncThunk<
  Post[],
  void,
  { rejectValue: string }
>('posts/fetchPosts', async (_, { rejectWithValue }) => {
  try {
    return await fetchPostsApi({ limit: 20, offset: 0 })
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error))
  }
})

// 发帖
export const createPost = createAsyncThunk<
  Post,
  PostPayload,
  { rejectValue: string }
>('posts/createPost', async (payload, { rejectWithValue }) => {
  try {
    return await createPostApi(payload)
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error))
  }
})

// 删除帖子；成功时把帖子 id 作为返回值，方便 reducer 从列表里移除
export const deletePost = createAsyncThunk<
  number,
  number,
  { rejectValue: string }
>('posts/deletePost', async (postId, { rejectWithValue }) => {
  try {
    await deletePostApi(postId)
    return postId
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error))
  }
})

const postsSlice = createSlice({
  name: 'posts',
  initialState,
  reducers: {
    // 清除上一次请求留下的错误提示
    clearPostsError(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // ---------- 加载动态 ----------
      .addCase(fetchPosts.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchPosts.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload
      })
      .addCase(fetchPosts.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload ?? '加载帖子失败'
      })

      // ---------- 发帖 ----------
      .addCase(createPost.pending, (state) => {
        state.submitting = true
        state.error = null
      })
      .addCase(createPost.fulfilled, (state, action) => {
        state.submitting = false
        // 新帖子放到最前面，和按时间倒序的后端保持一致
        state.items.unshift(action.payload)
      })
      .addCase(createPost.rejected, (state, action) => {
        state.submitting = false
        state.error = action.payload ?? '发布失败'
      })

      // ---------- 删除帖子 ----------
      .addCase(deletePost.pending, (state) => {
        state.error = null
      })
      .addCase(deletePost.fulfilled, (state, action) => {
        state.items = state.items.filter((post) => post.id !== action.payload)
      })
      .addCase(deletePost.rejected, (state, action) => {
        state.error = action.payload ?? '删除失败'
      })
  },
})

export const { clearPostsError } = postsSlice.actions
export default postsSlice.reducer
