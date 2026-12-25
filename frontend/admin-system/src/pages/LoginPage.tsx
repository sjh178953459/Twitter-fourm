import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'

import { useAppDispatch, useAppSelector } from '@/app/hooks'
import AuthField from '@/components/auth/AuthField'
import AuthModeLink from '@/components/auth/AuthModeLink'
import AuthSubmitButton from '@/components/auth/AuthSubmitButton'
import { clearAuthError, loginUser } from '@/features/auth/authSlice'
import type { LoginPayload } from '@/types'

// 从注册页跳转过来时，路由 state 里会带一条“注册成功”的提示
interface LoginLocationState {
  notice?: string
}

type LoginField = keyof LoginPayload

/**
 * 登录页。
 *
 * 只负责登录表单和登录成功后的跳转；
 * 外层泡沫落地页、彩色纸卡和进入动画都由 AuthShell 处理。
 */
function LoginPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()

  const { token, loading, error } = useAppSelector((state) => state.auth)
  const notice = (location.state as LoginLocationState | null)?.notice

  const formRef = useRef<HTMLFormElement>(null)
  const focusErrorsRef = useRef(false)

  const [values, setValues] = useState<LoginPayload>({
    username: '',
    password: '',
  })
  const [errors, setErrors] = useState<
    Partial<Record<LoginField, string>>
  >({})
  const [showPassword, setShowPassword] = useState(false)

  // 进入登录页时清除上一次留下的接口错误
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

  // 已经登录时直接回到首页
  if (token) {
    return <Navigate to="/" replace />
  }

  // 修改某个字段时清除该字段的错误；如果之前有接口错误，也一起清掉
  const handleChange =
    (field: LoginField) => (event: ChangeEvent<HTMLInputElement>) => {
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

  // 提交前在本地先检查必填项，避免无意义的接口请求
  const validate = (): boolean => {
    const next: Partial<Record<LoginField, string>> = {}

    if (!values.username.trim()) {
      next.username = '请输入用户名'
    }
    if (!values.password) {
      next.password = '请输入密码'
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

    const result = await dispatch(loginUser(values))

    if (loginUser.fulfilled.match(result)) {
      navigate('/', { replace: true })
    }
  }

  return (
    <>
      <h1 className="auth-title" id="auth-title">
        登录
      </h1>

      {/* 注册成功后返回登录页时显示的一次性提示 */}
      {notice && !error ? (
        <p className="auth-message" role="status">
          {notice}
        </p>
      ) : null}

      {/* 接口错误，例如用户名或密码错误 */}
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
          label="密码"
          name="password"
          type={showPassword ? 'text' : 'password'}
          value={values.password}
          onChange={handleChange('password')}
          error={errors.password}
          autoComplete="current-password"
          enterKeyHint="go"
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
          label="登录"
          loadingLabel="正在登录…"
          loading={loading}
        />
      </form>

      <p className="auth-switch">
        <AuthModeLink to="/register">创建账号</AuthModeLink>
      </p>
    </>
  )
}

export default LoginPage
