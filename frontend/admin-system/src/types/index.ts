// 对应后端的user格式
export interface User {
    id : number
    username : string
    email : string
    display_name : string
    bio : string | null
    avatar_url : string | null
    cover_url : string | null
    created_at : string
}

// 修改当前用户资料请求体；没传的字段保持不变，传 null 表示清除
export interface UserProfileUpdatePayload {
    avatar_url? : string | null
    cover_url? : string | null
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

// 帖子中展示的作者信息，和后端的 PostAuthor 对应
export interface PostAuthor {
    id : number
    username : string
    display_name : string
    avatar_url : string | null
}

// 一条帖子，和后端的 PostResponse 对应
export interface Post {
    id : number
    content : string
    created_at : string
    updated_at : string
    author : PostAuthor
    image_urls : string[]
    image_thumbnail_urls : string[]
    like_count : number
    comment_count : number
    liked_by_me : boolean
}

// 发帖 / 改帖请求体
export interface PostPayload {
    content : string
    image_urls : string[]
}

// 修改帖子请求体；目前只修改文字
export interface PostUpdatePayload {
    content : string
}

// 一条评论，对应后端的 CommentResponse
export interface Comment {
    id : number
    post_id : number
    content : string
    created_at : string
    author : PostAuthor
    like_count : number
    liked_by_me : boolean
}

// 发评论请求体
export interface CommentPayload {
    content : string
}
