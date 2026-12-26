import http from './http'

interface ImageUploadResponse {
  url: string
  thumbnail_url: string
}

// 上传单张图片，FormData 的 multipart 边界由 axios 自动生成
export async function uploadImageApi(file: File): Promise<ImageUploadResponse> {
  const formData = new FormData()
  formData.append('file', file)

  const response = await http.post<ImageUploadResponse>(
    '/media/images',
    formData,
    { timeout: 30000 },
  )
  return response.data
}
