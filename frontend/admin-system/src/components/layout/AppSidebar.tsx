import {
  HomeOutlined,
  LogoutOutlined,
  PlusOutlined,
  SearchOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { Link, NavLink } from 'react-router-dom'

import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { useRequestCompose } from '@/app/useRequestCompose'
import AppBrand from '@/components/layout/AppBrand'
import UserAvatar from '@/components/UserAvatar'
import { logout } from '@/features/auth/authSlice'

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `app-nav__link${isActive ? ' is-active' : ''}`

function AppSidebar() {
  const dispatch = useAppDispatch()
  const user = useAppSelector((state) => state.auth.user)
  const requestCompose = useRequestCompose()

  return (
    <aside className="app-sidebar" aria-label="主导航栏">
      <AppBrand />

      <nav className="app-nav" aria-label="主导航">
        <NavLink to="/" end className={navLinkClass}>
          <HomeOutlined className="app-nav__icon" aria-hidden="true" />
          <span>首页</span>
        </NavLink>

        <NavLink to="/explore" className={navLinkClass}>
          <SearchOutlined className="app-nav__icon" aria-hidden="true" />
          <span>探索</span>
        </NavLink>

        <NavLink to="/profile" className={navLinkClass}>
          <UserOutlined className="app-nav__icon" aria-hidden="true" />
          <span>个人资料</span>
        </NavLink>
      </nav>

      <button className="app-compose" type="button" onClick={requestCompose}>
        <PlusOutlined aria-hidden="true" />
        <span>发帖</span>
      </button>

      {user ? (
        <div className="app-account">
          <Link to="/profile" className="app-account__profile">
            <UserAvatar user={user} size="md" />

            <div className="app-account__text">
              <span className="app-account__name">
                {user.display_name || user.username}
              </span>
              <span className="app-account__handle">@{user.username}</span>
            </div>

            <span className="sr-only">查看个人资料</span>
          </Link>

          <button
            className="app-icon-button"
            type="button"
            aria-label="退出登录"
            title="退出登录"
            onClick={() => {
              dispatch(logout())
            }}
          >
            <LogoutOutlined aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div
          className="app-account app-account--loading"
          role="status"
          aria-label="正在加载账号信息"
        >
          <span className="app-account__avatar-placeholder" aria-hidden="true" />
          <div className="app-account__text" aria-hidden="true">
            <span className="skeleton-line skeleton-line--short" />
            <span className="skeleton-line skeleton-line--tiny" />
          </div>
        </div>
      )}
    </aside>
  )
}

export default AppSidebar
