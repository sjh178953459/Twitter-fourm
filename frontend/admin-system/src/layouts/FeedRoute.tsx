import { lazy, Suspense } from 'react'

/**
 * 首页动态流的按需加载边界。
 *
 * 登录页是未登录用户的第一屏，所以把 FeedPage、Ant Design 和帖子相关代码
 * 全部留在这个异步 chunk 中。只有用户确实进入受保护首页时才会下载。
 */
const FeedPage = lazy(() => import('@/pages/FeedPage'))

function FeedRoute() {
  return (
    <Suspense fallback={<div className="route-loading" aria-busy="true" />}>
      <FeedPage />
    </Suspense>
  )
}

export default FeedRoute
