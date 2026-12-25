import { useId } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'

interface AuthFieldProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'id' | 'aria-invalid' | 'aria-describedby'
  > {
  /** 显示在输入框上方的可见标签 */
  label: string
  /** 字段级错误；为空表示没有错误 */
  error?: string
  /** 输入框右侧的附加控件，例如密码显示/隐藏按钮 */
  trailing?: ReactNode
}

/**
 * 认证页面的原生输入框。
 *
 * 没有使用 Ant Design，原因有两个：
 * 1. 登录页是用户打开站点后的第一屏，原生控件能让初始 JS 更小；
 * 2. 输入框需要精确控制边框、焦点和错误样式，原生 input 更直接。
 *
 * 标签、错误提示和无障碍属性都在这里统一处理：
 * - label 用 htmlFor 绑定 input 的 id；
 * - 出错时 input 带 aria-invalid，并有 aria-describedby 指向错误文字；
 * - 密码显示/隐藏按钮通过 trailing 传入，放在输入框右侧。
 */
function AuthField({
  label,
  error,
  trailing,
  ...inputProps
}: AuthFieldProps) {
  const generatedId = useId()
  const errorId = `${generatedId}-error`
  const { className: inputClassName, ...inputRest } = inputProps

  return (
    <div
      className={[
        'auth-field',
        error ? 'auth-field--error' : '',
        trailing ? 'auth-field--with-trailing' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <label className="auth-field__label" htmlFor={generatedId}>
        {label}
      </label>

      <div className="auth-field__control">
        <input
          {...inputRest}
          id={generatedId}
          className={['auth-field__input', inputClassName]
            .filter(Boolean)
            .join(' ')}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />

        {trailing}
      </div>

      {error ? (
        <p className="auth-field__error" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  )
}

export default AuthField
