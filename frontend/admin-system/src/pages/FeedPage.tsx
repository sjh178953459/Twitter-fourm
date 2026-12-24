import { Button, Card, Typography } from 'antd'

import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { logout } from '@/features/auth/authSlice'

function FeedPage() {
  const dispatch = useAppDispatch()
  const user = useAppSelector((state) => state.auth.user)

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <Card style={{ width: '100%', maxWidth: 600 }}>
        <Typography.Title level={2} style={{ marginTop: 0 }}>
          首页
        </Typography.Title>

        <Typography.Paragraph>
          登录成功{user ? `，欢迎 ${user.display_name || user.username}` : ''}。
        </Typography.Paragraph>

        <Typography.Paragraph type="secondary">
          这里暂时是空白首页，下一阶段会把它换成真正的动态流。
        </Typography.Paragraph>

        <Button onClick={() => dispatch(logout())}>
          退出登录
        </Button>
      </Card>
    </main>
  )
}

export default FeedPage