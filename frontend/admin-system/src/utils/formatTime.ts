const timeFormatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

const dateFormatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: 'long',
})

// 后端返回的是 UTC 时间且不带时区标记，解析前先补上 Z，
// 否则浏览器会按本地时间理解，显示结果会差 8 小时。
function parseServerTime(value: string): Date {
  const normalized = /(?:Z|[+-]\d{2}:\d{2})$/.test(value)
    ? value
    : `${value}Z`

  return new Date(normalized)
}

export function formatTime(value: string): string {
  const date = parseServerTime(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }

  return timeFormatter.format(date)
}

export function formatDate(value: string): string {
  const date = parseServerTime(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }

  return dateFormatter.format(date)
}

export function formatRelativeTime(value: string): string {
  const date = parseServerTime(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }

  const diff = Date.now() - date.getTime()
  if (diff < 0) {
    return formatTime(value)
  }

  const minute = 60_000
  const hour = 60 * minute
  const day = 24 * hour

  if (diff < minute) {
    return '刚刚'
  }
  if (diff < hour) {
    return `${Math.floor(diff / minute)} 分钟前`
  }
  if (diff < day) {
    return `${Math.floor(diff / hour)} 小时前`
  }
  if (diff < 7 * day) {
    return `${Math.floor(diff / day)} 天前`
  }

  return formatTime(value)
}
