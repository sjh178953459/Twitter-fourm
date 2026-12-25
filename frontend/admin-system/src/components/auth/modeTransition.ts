import { createContext, useContext } from 'react'

export interface AuthModeTransitionValue {
  /** 在登录 / 注册之间切换；会先让当前内容滑出，再导航到目标页 */
  requestModeChange: (to: '/login' | '/register') => void
  /** 切换过程中暂时禁用切换链接，避免连续触发 */
  isSwitching: boolean
}

export const AuthModeTransitionContext =
  createContext<AuthModeTransitionValue | null>(null)

/**
 * 读取认证页的模式切换能力。
 *
 * 这个 Hook 只能用在 AuthShell 的子页面里；如果脱离外壳使用，
 * 会直接抛出错误，避免悄悄失去转场和防重复点击能力。
 */
export function useAuthModeTransition() {
  const value = useContext(AuthModeTransitionContext)

  if (!value) {
    throw new Error('useAuthModeTransition 必须在 AuthShell 内使用')
  }

  return value
}
