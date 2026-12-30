import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'

import {
  fetchCurrentUserApi,
  loginUserApi,
  registerUserApi,
} from '@/api/auth'
import { updateCurrentUserApi } from '@/api/users'
import { TOKEN_KEY } from '@/api/http'
import type {
  LoginPayload,
  RegisterPayload,
  User,
  UserProfileUpdatePayload,
} from '@/types'
import { getApiErrorMessage } from '@/utils/apiError'

// 登录成功后的返回值类型
interface LoginResult {
  token: string
  user: User
}

// Redux 中 auth 部分的状态类型
interface AuthState {
  user: User | null
  token: string | null
  loading: boolean
  error: string | null
}

// 页面刷新时，从 localStorage 尝试恢复 Token
const storedToken = localStorage.getItem(TOKEN_KEY)

const initialState: AuthState = {
  user: null,
  token: storedToken,
  loading: false,
  error: null,
}

// 登录异步操作
export const loginUser = createAsyncThunk<
  LoginResult,
  LoginPayload,
  { rejectValue: string }
>('auth/loginUser', async (payload, { rejectWithValue }) => {
  try {
    // 1. 调用登录接口拿到 Token
    const tokenResponse = await loginUserApi(payload)

    // 2. 先写入 localStorage，后面的 /users/me 请求
    //    才能通过请求拦截器自动带上这个 Token
    localStorage.setItem(TOKEN_KEY, tokenResponse.access_token)

    // 3. 获取完整用户信息
    const user = await fetchCurrentUserApi()

    return {
      token: tokenResponse.access_token,
      user,
    }
  } catch (error) {
    // 中间任何一步失败，都要清掉刚刚可能写入的 Token
    localStorage.removeItem(TOKEN_KEY)
    return rejectWithValue(getApiErrorMessage(error))
  }
})

// 注册异步操作
export const registerUser = createAsyncThunk<
  User,
  RegisterPayload,
  { rejectValue: string }
>('auth/registerUser', async (payload, { rejectWithValue }) => {
  try {
    return await registerUserApi(payload)
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error))
  }
})

// 刷新页面后，用本地 Token 重新获取当前用户信息
export const fetchCurrentUser = createAsyncThunk<
  User,
  void,
  { rejectValue: string }
>('auth/fetchCurrentUser', async (_, { rejectWithValue }) => {
  try {
    return await fetchCurrentUserApi()
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error))
  }
})

// 修改当前用户的头像 / 个人主页背景图
export const updateProfile = createAsyncThunk<
  User,
  UserProfileUpdatePayload,
  { rejectValue: string }
>('auth/updateProfile', async (payload, { rejectWithValue }) => {
  try {
    return await updateCurrentUserApi(payload)
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error))
  }
})

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    // 清除错误提示
    clearAuthError(state) {
      state.error = null
    },

    // 退出登录：清空 Redux 状态和本地 Token
    logout(state) {
      state.user = null
      state.token = null
      state.error = null
      localStorage.removeItem(TOKEN_KEY)
    },
  },
  extraReducers: (builder) => {
    builder
      // ---------- 登录 ----------
      .addCase(loginUser.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false
        state.token = action.payload.token
        state.user = action.payload.user
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload ?? '登录失败'
      })

      // ---------- 注册 ----------
      .addCase(registerUser.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(registerUser.fulfilled, (state) => {
        state.loading = false
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload ?? '注册失败'
      })

      // ---------- 恢复登录状态 ----------
      .addCase(fetchCurrentUser.pending, (state) => {
        state.loading = true
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.loading = false
        state.user = action.payload
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        // Token 无效或已过期：清空登录状态
        state.loading = false
        state.user = null
        state.token = null
        localStorage.removeItem(TOKEN_KEY)
      })

      // ---------- 修改头像 / 背景图 ----------
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.user = action.payload
      })
  },
})

export const { clearAuthError, logout } = authSlice.actions
export default authSlice.reducer
