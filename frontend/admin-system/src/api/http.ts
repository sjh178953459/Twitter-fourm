import axios from "axios";

// localStorage 中保存 Token 时使用的key。
// 其他文件也引用这个常量，避免手写字符串时的拼接
export const TOKEN_KEY = "forum_access_token"

// 创建aixos实例
// baseURL 为 /api
const http = axios.create({
    baseURL:"/api",
    timeout : 10000
})

// 请求拦截器
http.interceptors.request.use((config) => {
    const token = localStorage.getItem(TOKEN_KEY)

    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }

    // 必须把 config 返回，拦截器才能继续向下传递请求
    return config
})

// 响应拦截器
http.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem(TOKEN_KEY)

            // 只在当前不在登录页时候跳转
            if (window.location.pathname !== "/login"){
                window.location.href = "/login"
            }
        }
        return Promise.reject(error)
    },
)

export default http