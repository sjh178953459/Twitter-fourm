import { createBrowserRouter, Navigate } from 'react-router-dom'

import AuthLayout from '@/layouts/AuthLayout'
import AppShellRoute from '@/layouts/AppShellRoute'
import FeedRoute from '@/layouts/FeedRoute'
import ExploreRoute from '@/layouts/ExploreRoute'
import PostDetailRoute from '@/layouts/PostDetailRoute'
import ProfileRoute from '@/layouts/ProfileRoute'
import LoginPage from '@/pages/LoginPage'
import RegisterPage from '@/pages/RegisterPage'
import ProtectedRoute from './ProtectedRoute'

const router = createBrowserRouter([
  // 登录 / 注册共用的泡沫外壳
  {
    element: <AuthLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },

  // 受保护页面：必须登录
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShellRoute />,
        children: [
          { index: true, element: <FeedRoute /> },
          { path: 'explore', element: <ExploreRoute /> },
          { path: 'posts/:postId', element: <PostDetailRoute /> },
          { path: 'profile', element: <ProfileRoute /> },
        ],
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
