import {
  HomeOutlined,
  PlusOutlined,
  SearchOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { useEffect } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'

import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { useRequestCompose } from '@/app/useRequestCompose'
import AppRightRail from '@/components/layout/AppRightRail'
import AppSidebar from '@/components/layout/AppSidebar'
import AppBrand from '@/components/layout/AppBrand'
import UserAvatar from '@/components/UserAvatar'
import {
  clearPostsError,
  fetchPosts,
} from '@/features/posts/postsSlice'
import '@/styles/app.css'

const bottomNavClass = ({ isActive }: { isActive: boolean }) =>
  `app-bottom-nav__link${isActive ? ' is-active' : ''}`

function AppLayout() {
  const dispatch = useAppDispatch()
  const user = useAppSelector((state) => state.auth.user)
  const requestCompose = useRequestCompose()

  // 进入应用时加载一次动态；各个页面共用这份列表
  useEffect(() => {
    dispatch(clearPostsError())
    void dispatch(fetchPosts())
  }, [dispatch])

  return (
    <div className="app-shell">
      <a className="app-skip-link" href="#main-content">
        跳到主要内容
      </a>

      <header className="app-mobile-bar">
        <AppBrand />
        <Link
          to="/profile"
          className="app-mobile-bar__account"
          aria-label="个人资料"
        >
          {user ? (
            <UserAvatar user={user} size="sm" />
          ) : (
            <span
              className="app-mobile-bar__avatar-placeholder"
              aria-hidden="true"
            />
          )}
        </Link>
      </header>

      <AppSidebar />

      <div className="app-center">
        <Outlet />
      </div>

      <AppRightRail />

      <nav className="app-bottom-nav" aria-label="移动端主导航">
        <NavLink to="/" end className={bottomNavClass}>
          <HomeOutlined aria-hidden="true" />
          <span>首页</span>
        </NavLink>

        <NavLink to="/explore" className={bottomNavClass}>
          <SearchOutlined aria-hidden="true" />
          <span>探索</span>
        </NavLink>

        <button
          className="app-bottom-nav__link app-bottom-nav__compose"
          type="button"
          onClick={requestCompose}
        >
          <span className="app-bottom-nav__plus" aria-hidden="true">
            <PlusOutlined />
          </span>
          <span>发帖</span>
        </button>

        <NavLink to="/profile" className={bottomNavClass}>
          <UserOutlined aria-hidden="true" />
          <span>个人资料</span>
        </NavLink>
      </nav>
    </div>
  )
}

export default AppLayout
