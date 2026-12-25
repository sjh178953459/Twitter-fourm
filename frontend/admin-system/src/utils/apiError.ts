import axios from 'axios'

// 把不同来源的错误统一变成可展示的文字
export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    // FastAPI 的错误通常放在 response.data.detail
    const detail = error.response?.data?.detail

    // 业务错误，例如“帖子不存在”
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
