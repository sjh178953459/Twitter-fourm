// 对应后端的user格式
export interface User {
    id : number
    username : string
    email : string
    display_name : string
    bio : string | null
    avatar_url : string | null
    created_at : string
}

// 注册接口发送的 JSON 数据
export interface RegisterPayload {
    username : string
    email : string
    password : string
    display_name : string
}

// 登录接口发送的 JSON 数据
export interface LoginPayload {
    username : string
    password : string
}

// 登录接口返回的数据
export interface TokenResponse {
    access_token : string
    token_type : string
}