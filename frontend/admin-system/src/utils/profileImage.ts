// 头像 / 背景图受上传接口限制，选择文件时先在本地检查一遍
const MAX_IMAGE_MB = 5
const MAX_IMAGE_BYTES = MAX_IMAGE_MB * 1024 * 1024
const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
])

export const PROFILE_IMAGE_ACCEPT =
  'image/jpeg,image/png,image/webp,image/gif'

export type ProfileImageKind = 'avatar' | 'cover'

// 返回第一条错误信息；通过校验时返回 null
export function validateProfileImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return '只支持 JPG、PNG、WebP 或 GIF 图片'
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `图片不能超过 ${MAX_IMAGE_MB}MB`
  }
  return null
}
