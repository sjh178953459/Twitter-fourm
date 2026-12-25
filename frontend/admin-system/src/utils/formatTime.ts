const formatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatTime(value: string): string {
  // 后端返回的是 UTC 时间且不带时区标记，解析前先补上 Z，
  // 否则浏览器会按本地时间理解，显示结果会差 8 小时。
  const normalized = /(?:Z|[+-]\d{2}:\d{2})$/.test(value)
    ? value
    : `${value}Z`

  const date = new Date(normalized)
  if (Number.isNaN(date.getTime())) {
    return value
  }

  return formatter.format(date)
}
