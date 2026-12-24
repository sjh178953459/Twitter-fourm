import { createBrowserRouter, Navigate } from 'react-router-dom'

import ProtectedRoute from './ProtectedRoute'
import FeedPage from '@/pages/FeedPage'
import LoginPage from '@/pages/LoginPage'
import RegisterPage from '@/pages/RegisterPage'

const router = createBrowserRouter([
  // 公开页面：不需要登录
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },

  // 受保护页面：必须登录
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: '/',
        element: <FeedPage />,
      },
    ],
  },

  // 其他不存在的地址统一回到首页
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
])

export default router