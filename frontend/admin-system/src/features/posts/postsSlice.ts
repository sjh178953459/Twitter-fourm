import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'

import {
  createPostApi,
  deletePostApi,
  fetchPostApi,
  fetchPostsApi,
  likePostApi,
  unlikePostApi,
  updatePostApi,
} from '@/api/posts'
import { updateProfile } from '@/features/auth/authSlice'
import type { Post, PostPayload } from '@/types'
import { getApiErrorMessage } from '@/utils/apiError'

interface PostsState {
  items: Post[]
  loading: boolean
  submitting: boolean
  fetchError: string | null
  error: string | null
  composeFocus: number

  // 帖子详情页
  activePost: Post | null
  detailPostId: number | null
  detailLoading: boolean
  detailError: string | null

  // 正在请求点赞的帖子 id，用来禁用对应按钮
  likingPostIds: number[]
}

const initialState: PostsState = {
  items: [],
  loading: false,
  submitting: false,
  fetchError: null,
  error: null,
  composeFocus: 0,
  activePost: null,
  detailPostId: null,
  detailLoading: false,
  detailError: null,
  likingPostIds: [],
}

// 加载第一页动态
export const fetchPosts = createAsyncThunk<
  Post[],
  void,
  { rejectValue: string }
>('posts/fetchPosts', async (_, { rejectWithValue }) => {
  try {
    return await fetchPostsApi({ limit: 50, offset: 0 })
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error))
  }
})

// 加载单条帖子详情
export const fetchPostDetail = createAsyncThunk<
  Post,
  number,
  { rejectValue: string }
>('posts/fetchPostDetail', async (postId, { rejectWithValue }) => {
  try {
    return await fetchPostApi(postId)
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

// 修改帖子正文
export const updatePost = createAsyncThunk<
  Post,
  { postId: number; content: string },
  { rejectValue: string }
>(
  'posts/updatePost',
  async ({ postId, content }, { rejectWithValue }) => {
    try {
      return await updatePostApi(postId, { content })
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error))
    }
  },
)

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

// 点赞 / 取消点赞；liked 是用户希望变成的状态
export const togglePostLike = createAsyncThunk<
  Post,
  { postId: number; liked: boolean },
  { rejectValue: string }
>(
  'posts/togglePostLike',
  async ({ postId, liked }, { rejectWithValue }) => {
    try {
      return liked
        ? await likePostApi(postId)
        : await unlikePostApi(postId)
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error))
    }
  },
)

// 详情页和动态流里可能是同一条帖子，更新时两边一起同步
function syncPost(state: PostsState, updated: Post) {
  const index = state.items.findIndex((post) => post.id === updated.id)
  if (index !== -1) {
    state.items[index] = updated
  }

  if (state.activePost?.id === updated.id) {
    state.activePost = updated
  }
}

function adjustCommentCount(
  state: PostsState,
  postId: number,
  delta: number,
) {
  const adjust = (post: Post) => {
    if (post.id === postId) {
      post.comment_count = Math.max(0, post.comment_count + delta)
    }
  }

  const index = state.items.findIndex((post) => post.id === postId)
  if (index !== -1) {
    adjust(state.items[index])
  }

  if (state.activePost?.id === postId) {
    adjust(state.activePost)
  }
}

const postsSlice = createSlice({
  name: 'posts',
  initialState,
  reducers: {
    // 清除这一次操作留下的错误提示
    clearPostsError(state) {
      state.fetchError = null
      state.error = null
    },

    // 让发帖框获得焦点；递增计数的目的是支持“跨页面再聚焦”
    requestComposeFocus(state) {
      state.composeFocus += 1
    },
    consumeComposeFocus(state) {
      state.composeFocus = 0
    },

    // 评论新增 / 删除后，手动同步帖子上的评论数
    adjustPostCommentCount(
      state,
      action: PayloadAction<{ postId: number; delta: number }>,
    ) {
      adjustCommentCount(
        state,
        action.payload.postId,
        action.payload.delta,
      )
    },
  },
  extraReducers: (builder) => {
    builder
      // ---------- 加载动态 ----------
      .addCase(fetchPosts.pending, (state) => {
        state.loading = true
        state.fetchError = null
      })
      .addCase(fetchPosts.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload
      })
      .addCase(fetchPosts.rejected, (state, action) => {
        state.loading = false
        state.fetchError = action.payload ?? '加载帖子失败'
      })

      // ---------- 加载帖子详情 ----------
      .addCase(fetchPostDetail.pending, (state, action) => {
        state.detailPostId = action.meta.arg
        state.detailLoading = true
        state.detailError = null
        state.error = null

        if (state.activePost?.id !== action.meta.arg) {
          state.activePost = null
        }
      })
      .addCase(fetchPostDetail.fulfilled, (state, action) => {
        if (state.detailPostId !== action.meta.arg) {
          return
        }

        state.detailLoading = false
        state.detailError = null
        state.activePost = action.payload
        syncPost(state, action.payload)
      })
      .addCase(fetchPostDetail.rejected, (state, action) => {
        if (state.detailPostId !== action.meta.arg) {
          return
        }

        state.detailLoading = false
        state.detailError = action.payload ?? '加载帖子失败'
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

      // ---------- 修改帖子 ----------
      // 错误由编辑表单自己展示，这里只负责同步成功后的内容
      .addCase(updatePost.fulfilled, (state, action) => {
        syncPost(state, action.payload)
      })

      // ---------- 删除帖子 ----------
      .addCase(deletePost.pending, (state) => {
        state.error = null
      })
      .addCase(deletePost.fulfilled, (state, action) => {
        state.items = state.items.filter(
          (post) => post.id !== action.payload,
        )
        if (state.activePost?.id === action.payload) {
          state.activePost = null
        }
        state.likingPostIds = state.likingPostIds.filter(
          (id) => id !== action.payload,
        )
      })
      .addCase(deletePost.rejected, (state, action) => {
        state.error = action.payload ?? '删除失败'
      })

      // ---------- 点赞 / 取消点赞 ----------
      .addCase(togglePostLike.pending, (state, action) => {
        state.error = null
        if (!state.likingPostIds.includes(action.meta.arg.postId)) {
          state.likingPostIds.push(action.meta.arg.postId)
        }
      })
      .addCase(togglePostLike.fulfilled, (state, action) => {
        state.likingPostIds = state.likingPostIds.filter(
          (id) => id !== action.meta.arg.postId,
        )
        syncPost(state, action.payload)
      })
      .addCase(togglePostLike.rejected, (state, action) => {
        state.likingPostIds = state.likingPostIds.filter(
          (id) => id !== action.meta.arg.postId,
        )
        state.error = action.payload ?? '点赞失败'
      })

      // ---------- 头像修改后同步帖子中的作者头像 ----------
      .addCase(updateProfile.fulfilled, (state, action) => {
        const { id, avatar_url, display_name } = action.payload
        const syncAuthor = (post: Post) => {
          if (post.author.id !== id) {
            return
          }
          post.author.avatar_url = avatar_url
          post.author.display_name = display_name
        }

        state.items.forEach(syncAuthor)
        if (state.activePost) {
          syncAuthor(state.activePost)
        }
      })
  },
})

export const {
  clearPostsError,
  requestComposeFocus,
  consumeComposeFocus,
  adjustPostCommentCount,
} = postsSlice.actions
export default postsSlice.reducer
