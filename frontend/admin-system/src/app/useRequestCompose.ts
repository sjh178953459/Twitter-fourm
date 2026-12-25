import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { useAppDispatch } from '@/app/hooks'
import { requestComposeFocus } from '@/features/posts/postsSlice'

/**
 * 请求把焦点交给发帖框。
 *
 * 发帖框只存在于首页，所以如果当前在探索 / 个人资料页，
 * 先回到首页，再由 Redux 里的 composeFocus 计数通知刚挂载的发帖框聚焦。
 */
export function useRequestCompose(): () => void {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()

  return useCallback(() => {
    dispatch(requestComposeFocus())

    if (location.pathname !== '/') {
      navigate('/')
    }
  }, [dispatch, location.pathname, navigate])
}
