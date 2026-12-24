import { useEffect } from 'react'
import { Button, Card, Form, Input, Typography } from 'antd'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { clearAuthError, registerUser } from '@/features/auth/authSlice'
import type { RegisterPayload } from '@/types'

function RegisterPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  const { token, loading, error } = useAppSelector((state) => state.auth)

  useEffect(() => {
    dispatch(clearAuthError())
  }, [dispatch])

  // 已经登录的用户不需要再注册
  if (token) {
    return <Navigate to="/" replace />
  }

  const handleSubmit = async (values: RegisterPayload) => {
    const result = await dispatch(registerUser(values))

    // 注册成功后跳到登录页，由用户自己登录
    if (registerUser.fulfilled.match(result)) {
      navigate('/login', { replace: true })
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
      <Card style={{ width: '100%', maxWidth: 420 }}>
        <Typography.Title level={2} style={{ marginTop: 0 }}>
          注册
        </Typography.Title>

        {error && (
          <Typography.Paragraph type="danger" style={{ marginBottom: 16 }}>
            {error}
          </Typography.Paragraph>
        )}

        <Form<RegisterPayload>
          layout="vertical"
          requiredMark={false}
          onFinish={handleSubmit}
        >
          <Form.Item
            label="用户名"
            name="username"
            rules={[
              { required: true, message: '请输入用户名' },
              { min: 3, max: 50, message: '用户名长度应为 3 到 50 个字符' },
            ]}
          >
            <Input
              placeholder="请输入用户名"
              autoComplete="username"
            />
          </Form.Item>

          <Form.Item
            label="邮箱"
            name="email"
            rules={[
              { required: true, message: '请输入邮箱' },
              { type: 'email', message: '邮箱格式不正确' },
            ]}
          >
            <Input
              placeholder="请输入邮箱"
              autoComplete="email"
            />
          </Form.Item>

          <Form.Item
            label="昵称"
            name="display_name"
            rules={[{ max: 50, message: '昵称最多 50 个字符' }]}
          >
            <Input
              placeholder="选填，不填则使用用户名"
              autoComplete="nickname"
            />
          </Form.Item>

          <Form.Item
            label="密码"
            name="password"
            rules={[
              { required: true, message: '请输入密码' },
              { min: 8, message: '密码至少 8 位' },
            ]}
          >
            <Input.Password
              placeholder="请输入密码，至少 8 位"
              autoComplete="new-password"
            />
          </Form.Item>

          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            block
          >
            注册
          </Button>
        </Form>

        <div style={{ marginTop: 16, textAlign: 'center' }}>
          已经有账号？ <Link to="/login">去登录</Link>
        </div>
      </Card>
    </main>
  )
}

export default RegisterPage