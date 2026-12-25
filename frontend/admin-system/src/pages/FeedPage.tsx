import { useEffect } from 'react'
import { Alert, Button, Empty, Spin, Typography } from 'antd'

import { useAppDispatch, useAppSelector } from '@/app/hooks'
import PostCard from '@/components/PostCard'
import PostComposer from '@/components/PostComposer'
import { logout } from '@/features/auth/authSlice'
import { clearPostsError, fetchPosts } from '@/features/posts/postsSlice'

function FeedPage() {
  const dispatch = useAppDispatch()
  const user = useAppSelector((state) => state.auth.user)
  const { items, loading, error } = useAppSelector((state) => state.posts)

  // 进入首页时加载动态
  useEffect(() => {
    dispatch(clearPostsError())
    void dispatch(fetchPosts())
  }, [dispatch])

  return (
    <main style={{ maxWidth: 680, margin: '0 auto', padding: '24px 16px' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 20,
        }}
      >
        <Typography.Title level={3} style={{ margin: 0 }}>
          动态
        </Typography.Title>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {user ? (
            <Typography.Text type="secondary">
              {user.display_name || user.username}
            </Typography.Text>
          ) : null}
          <Button onClick={() => dispatch(logout())}>退出登录</Button>
        </div>
      </header>

      <PostComposer />

      {error ? (
        <Alert
          type="error"
          showIcon
          title={error}
          style={{ marginBottom: 16 }}
        />
      ) : null}

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
          <Spin />
        </div>
      ) : items.length === 0 ? (
        <Empty
          description="还没有帖子，来发第一条吧"
          style={{ marginTop: 48 }}
        />
      ) : (
        <>
          {items.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </>
      )}
    </main>
  )
}

export default FeedPage
