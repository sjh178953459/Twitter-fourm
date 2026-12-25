import { Outlet } from 'react-router-dom'

import AuthShell from '@/components/auth/AuthShell'

/**
 * 登录 / 注册共用布局。
 *
 * AuthShell 放在路由的父级，因此：
 * - 从 /login 切到 /register 时，外壳不会重新挂载；
 * - 泡沫打开后的表单状态会保留，不会再次播放一遍进入动画；
 * - 刷新页面时整个布局重新挂载，所以会重新出现落地页。
 */
function AuthLayout() {
  return (
    <AuthShell>
      <Outlet />
    </AuthShell>
  )
}

export default AuthLayout
