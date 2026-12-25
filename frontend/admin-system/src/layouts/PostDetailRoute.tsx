import { lazy, Suspense } from 'react'
import { useParams } from 'react-router-dom'

const PostDetailPage = lazy(() => import('@/pages/PostDetailPage'))

function PostDetailRoute() {
  const { postId } = useParams()

  return (
    <Suspense fallback={<div className="route-loading" aria-busy="true" />}>
      {/* 用 key 让切换帖子时重置评论输入等本地状态 */}
      <PostDetailPage key={postId} />
    </Suspense>
  )
}

export default PostDetailRoute
