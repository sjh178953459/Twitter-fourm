import { Navigate, Outlet } from 'react-router-dom'

import { useAppSelector } from '@/app/hooks'

// 路由守卫：没有 Token 就不允许进入子路由
function ProtectedRoute() {
  const token = useAppSelector((state) => state.auth.token)

  if (!token) {
    // replace 表示替换当前历史记录，避免用户点后退又回到受保护页面
    return <Navigate to="/login" replace />
  }

  // 有 Token 时渲染子路由页面
  return <Outlet />
}

export default ProtectedRoute