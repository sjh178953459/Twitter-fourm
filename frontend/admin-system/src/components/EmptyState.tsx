import BrandBubbles from '@/components/BrandBubbles'

interface EmptyStateProps {
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
}

function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="empty-state">
      <BrandBubbles className="empty-state__art" />
      <h2 className="empty-state__title">{title}</h2>
      <p className="empty-state__desc">{description}</p>

      {actionLabel && onAction ? (
        <button
          className="app-button app-button--primary"
          type="button"
          onClick={onAction}
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  )
}

export default EmptyState
