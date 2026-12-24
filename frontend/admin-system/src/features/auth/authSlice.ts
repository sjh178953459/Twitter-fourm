import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import axios from 'axios'

import {
  fetchCurrentUserApi,
  loginUserApi,
  registerUserApi,
} from '@/api/auth'
import { TOKEN_KEY } from '@/api/http'
import type { LoginPayload, RegisterPayload, User } from '@/types'

// 把不同来源的错误统一变成可展示的文字。
function getAuthErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    // FastAPI 的错误通常放在 response.data.detail
    const detail = error.response?.data?.detail

    // 业务错误，例如“用户名或密码错误”
    if (typeof detail === 'string') {
      return detail
    }

    // 422 参数校验错误：detail 是数组
    if (Array.isArray(detail) && detail.length > 0) {
      const firstError = detail[0] as { msg?: string }
      return firstError.msg ?? '提交的数据格式不正确'
    }

    return '请求失败，请稍后重试'
  }

  // 不是 axios 错误，通常是网络问题或后端没启动
  return '网络异常，请确认后端服务已启动'
}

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
    return rejectWithValue(getAuthErrorMessage(error))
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
    return rejectWithValue(getAuthErrorMessage(error))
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
    return rejectWithValue(getAuthErrorMessage(error))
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
  },
})

export const { clearAuthError, logout } = authSlice.actions
export default authSlice.reducer