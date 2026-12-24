// 只负责发送http请求，不负责保存数据
import http from "./http"

import type {
    LoginPayload,
    RegisterPayload,
    TokenResponse,
    User
}from '@/types'

// 注册新用户
export async function registerUserApi(
    payload : RegisterPayload,
): Promise<User> {
    const response = await http.post<User>('/auth/register',payload)
    return response.data
}

// 登录，成功后返回 access_token
export async function loginUserApi(
    payload : LoginPayload,
): Promise<TokenResponse> {
    const response = await http.post<TokenResponse>('/auth/login',payload)
    return response.data
}

// 获取当前登录用户
// 请求会自动带上请求拦截器加入的 Authorization 请求头
export async function fetchCurrentUserApi():Promise<User> {
    const response = await http.get<User>('/users/me')
    return response.data
}