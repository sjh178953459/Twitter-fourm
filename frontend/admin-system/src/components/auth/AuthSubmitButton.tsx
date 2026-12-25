interface AuthSubmitButtonProps {
  /** 空闲状态下的按钮文字 */
  label: string
  /** 提交中的按钮文字 */
  loadingLabel: string
  /** 是否正在等待接口返回 */
  loading: boolean
}

/**
 * 认证表单的主操作按钮。
 *
 * 用原生 button 是为了让登录页不依赖组件库，也方便精确控制按下反馈和加载状态。
 * 提交期间按钮会被禁用，同时带上 aria-busy，屏幕阅读器可以知道请求正在进行。
 */
function AuthSubmitButton({
  label,
  loadingLabel,
  loading,
}: AuthSubmitButtonProps) {
  return (
    <button
      className="auth-submit"
      type="submit"
      disabled={loading}
      aria-busy={loading}
    >
      <span>{loading ? loadingLabel : label}</span>

      {loading ? (
        <span className="auth-submit__spinner" aria-hidden="true" />
      ) : (
        <svg
          className="auth-submit__arrow"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M4 10h11M10.5 5l5 5-5 5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  )
}

export default AuthSubmitButton
