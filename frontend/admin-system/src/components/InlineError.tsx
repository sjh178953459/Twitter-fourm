interface InlineErrorProps {
  message: string
  onDismiss: () => void
}

function InlineError({ message, onDismiss }: InlineErrorProps) {
  return (
    <div className="inline-error" role="alert">
      <span>{message}</span>
      <button className="link-button" type="button" onClick={onDismiss}>
        关闭
      </button>
    </div>
  )
}

export default InlineError
