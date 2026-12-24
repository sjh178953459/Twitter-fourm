import { useEffect } from 'react'
import { Button, Card, Form, Input, Typography } from 'antd'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { clearAuthError, loginUser } from '@/features/auth/authSlice'
import type { LoginPayload } from '@/types'

function LoginPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  // 从 Redux 读取登录状态
  const { token, loading, error } = useAppSelector((state) => state.auth)

  // 进入登录页时，清除上一次留下的错误提示
  useEffect(() => {
    dispatch(clearAuthError())
  }, [dispatch])

  // 如果已经登录，就不需要再显示登录页，直接回首页
  if (token) {
    return <Navigate to="/" replace />
  }

  // 表单提交成功后调用
  const handleSubmit = async (values: LoginPayload) => {
    const result = await dispatch(loginUser(values))

    // fulfilled 表示登录成功
    if (loginUser.fulfilled.match(result)) {
      navigate('/', { replace: true })
    }
  }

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
      <Card style={{ width: '100%', maxWidth: 400 }}>
        <Typography.Title level={2} style={{ marginTop: 0 }}>
          登录
        </Typography.Title>

        {error && (
          <Typography.Paragraph type="danger" style={{ marginBottom: 16 }}>
            {error}
          </Typography.Paragraph>
        )}

        <Form<LoginPayload>
          layout="vertical"
          requiredMark={false}
          onFinish={handleSubmit}
        >
          <Form.Item
            label="用户名"
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input
              placeholder="请输入用户名"
              autoComplete="username"
            />
          </Form.Item>

          <Form.Item
            label="密码"
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              placeholder="请输入密码"
              autoComplete="current-password"
            />
          </Form.Item>

          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            block
          >
            登录
          </Button>
        </Form>

        <div style={{ marginTop: 16, textAlign: 'center' }}>
          还没有账号？ <Link to="/register">去注册</Link>
        </div>
      </Card>
    </main>
  )
}

export default LoginPage