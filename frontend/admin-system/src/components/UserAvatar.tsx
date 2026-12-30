import { useState } from 'react'

interface AvatarUser {
  display_name: string
  username: string
  avatar_url: string | null
}

interface UserAvatarProps {
  user: AvatarUser
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

// 和登录 / 注册页的色块保持一致，没有上传头像时也能有稳定的颜色
const AVATAR_COLORS = [
  '#dceeb1',
  '#f3c9b6',
  '#f4ecd6',
  '#c8e6cd',
  '#dfe6ff',
]

function pickAvatarColor(username: string): string {
  let hash = 0

  for (const char of username) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  }

  return AVATAR_COLORS[hash % AVATAR_COLORS.length]
}

/**
 * 头像组件。
 *
 * 这里的头像始终是装饰性的：名字就在旁边，或者外层链接带有 aria-label，
 * 因此根节点设置 aria-hidden，避免读屏器把“头像”再念一遍。
 */
function UserAvatar({ user, size = 'md', className }: UserAvatarProps) {
  // 记住加载失败的那一个地址；换新地址后会重新尝试
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  const displayName = (user.display_name || user.username).trim()
  const initial = Array.from(displayName)[0]?.toUpperCase() ?? '?'
  const showImage =
    Boolean(user.avatar_url) && failedUrl !== user.avatar_url
  const classes = ['avatar', `avatar--${size}`, className]
    .filter(Boolean)
    .join(' ')

  return (
    <span
      className={classes}
      style={{ backgroundColor: pickAvatarColor(user.username) }}
      aria-hidden="true"
    >
      {showImage ? (
        <img
          className="avatar__image"
          src={user.avatar_url ?? undefined}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailedUrl(user.avatar_url)}
        />
      ) : (
        <span className="avatar__initial">{initial}</span>
      )}
    </span>
  )
}

export default UserAvatar
