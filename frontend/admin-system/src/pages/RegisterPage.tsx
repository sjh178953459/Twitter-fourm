import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'

import { useAppDispatch, useAppSelector } from '@/app/hooks'
import AuthField from '@/components/auth/AuthField'
import AuthModeLink from '@/components/auth/AuthModeLink'
import AuthSubmitButton from '@/components/auth/AuthSubmitButton'
import { clearAuthError, registerUser } from '@/features/auth/authSlice'
import type { RegisterPayload } from '@/types'

type RegisterField = keyof RegisterPayload

// 简单但足够可靠的邮箱格式检查；真正的邮箱有效性仍由后端最终确认
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * 注册页。
 *
 * 和登录页共用 AuthShell，但表单字段更多，所以四个字段上下排列。
 * 切换时 AuthShell 会把纸卡高度平滑地过渡到新表单的高度。
 * 注册成功后不会自动登录，而是跳到登录页并显示一条成功提示。
 */
function RegisterPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  const { token, loading, error } = useAppSelector((state) => state.auth)

  const formRef = useRef<HTMLFormElement>(null)
  const focusErrorsRef = useRef(false)

  const [values, setValues] = useState<RegisterPayload>({
    username: '',
    email: '',
    display_name: '',
    password: '',
  })
  const [errors, setErrors] = useState<
    Partial<Record<RegisterField, string>>
  >({})
  const [showPassword, setShowPassword] = useState(false)

  // 进入注册页时清除上一次留下的接口错误
  useEffect(() => {
    dispatch(clearAuthError())
  }, [dispatch])

  // 校验失败后，把焦点交给第一个出错的输入框
  useEffect(() => {
    if (!focusErrorsRef.current) {
      return
    }

    focusErrorsRef.current = false
    formRef.current
      ?.querySelector<HTMLElement>('[aria-invalid="true"]')
      ?.focus({ preventScroll: true })
  }, [errors])

  // 已经登录时不需要再注册
  if (token) {
    return <Navigate to="/" replace />
  }

  // 修改某个字段时清除该字段的错误；如果之前有接口错误，也一起清掉
  const handleChange =
    (field: RegisterField) => (event: ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value

      setValues((previous) => ({ ...previous, [field]: value }))
      setErrors((previous) => {
        if (!previous[field]) {
          return previous
        }

        const next = { ...previous }
        delete next[field]
        return next
      })

      if (error) {
        dispatch(clearAuthError())
      }
    }

  // 提交前在本地检查字段长度、必填项和邮箱格式
  const validate = (): boolean => {
    const next: Partial<Record<RegisterField, string>> = {}
    const username = values.username
    const email = values.email
    const displayName = values.display_name
    const password = values.password

    if (!username.trim()) {
      next.username = '请输入用户名'
    } else if (username.length < 3 || username.length > 50) {
      next.username = '用户名长度应为 3 到 50 个字符'
    }

    if (!email.trim()) {
      next.email = '请输入邮箱'
    } else if (!EMAIL_PATTERN.test(email)) {
      next.email = '邮箱格式不正确'
    }

    if (displayName.length > 50) {
      next.display_name = '昵称最多 50 个字符'
    }

    if (!password) {
      next.password = '请输入密码'
    } else if (password.length < 8) {
      next.password = '密码至少 8 位'
    } else if (password.length > 128) {
      next.password = '密码最多 128 位'
    }

    if (Object.keys(next).length > 0) {
      focusErrorsRef.current = true
      setErrors(next)
      return false
    }

    setErrors({})
    return true
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (loading || !validate()) {
      return
    }

    const result = await dispatch(registerUser(values))

    // 注册成功后跳转到登录页，并通过路由 state 带一条提示
    if (registerUser.fulfilled.match(result)) {
      navigate('/login', {
        replace: true,
        state: { notice: '账号创建成功，请登录。' },
      })
    }
  }

  return (
    <>
      <h1 className="auth-title" id="auth-title">
        注册
      </h1>

      {/* 接口错误，例如用户名已存在、邮箱已被注册 */}
      {error ? (
        <p className="auth-message auth-message--error" role="alert">
          {error}
        </p>
      ) : null}

      <form
        className="auth-form"
        ref={formRef}
        noValidate
        onSubmit={handleSubmit}
        aria-busy={loading}
      >
        <AuthField
          label="用户名"
          name="username"
          value={values.username}
          onChange={handleChange('username')}
          error={errors.username}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="next"
          disabled={loading}
        />

        <AuthField
          label="邮箱"
          name="email"
          type="email"
          inputMode="email"
          value={values.email}
          onChange={handleChange('email')}
          error={errors.email}
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="next"
          disabled={loading}
        />

        <AuthField
          label="昵称（选填）"
          name="display_name"
          value={values.display_name}
          onChange={handleChange('display_name')}
          error={errors.display_name}
          autoComplete="nickname"
          enterKeyHint="next"
          disabled={loading}
        />

        <AuthField
          label="密码"
          name="password"
          type={showPassword ? 'text' : 'password'}
          value={values.password}
          onChange={handleChange('password')}
          error={errors.password}
          autoComplete="new-password"
          enterKeyHint="done"
          disabled={loading}
          trailing={
            <button
              className="auth-field__toggle"
              type="button"
              aria-label={showPassword ? '隐藏密码' : '显示密码'}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M2.8 12s3.3-5.2 9.2-5.2S21.2 12 21.2 12s-3.3 5.2-9.2 5.2S2.8 12 2.8 12Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle
                  cx="12"
                  cy="12"
                  r="2.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                {!showPassword ? (
                  <path
                    d="M4.2 4.2 19.8 19.8"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                ) : null}
              </svg>
            </button>
          }
        />

        <AuthSubmitButton
          label="创建账号"
          loadingLabel="正在创建…"
          loading={loading}
        />
      </form>

      <p className="auth-switch">
        <AuthModeLink to="/login">去登录</AuthModeLink>
      </p>
    </>
  )
}

export default RegisterPage
