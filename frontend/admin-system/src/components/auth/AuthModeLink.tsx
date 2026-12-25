import type { MouseEvent, ReactNode } from 'react'

import { useAuthModeTransition } from './modeTransition'

interface AuthModeLinkProps {
  to: '/login' | '/register'
  children: ReactNode
}

/**
 * 登录 / 注册切换链接。
 *
 * 仍然渲染成普通的 <a>，所以中键新开标签页、复制链接和右键菜单都保留；
 * 普通左键点击则交给 AuthShell 播放退出 + 进入转场，而不是瞬间换页。
 */
function AuthModeLink({ to, children }: AuthModeLinkProps) {
  const { requestModeChange, isSwitching } = useAuthModeTransition()

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    // 带修饰键的点击保留浏览器默认行为，例如 Ctrl / Cmd 点击新开标签页
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }

    event.preventDefault()

    if (!isSwitching) {
      requestModeChange(to)
    }
  }

  return (
    <a
      href={to}
      aria-disabled={isSwitching || undefined}
      onClick={handleClick}
    >
      {children}
    </a>
  )
}

export default AuthModeLink
