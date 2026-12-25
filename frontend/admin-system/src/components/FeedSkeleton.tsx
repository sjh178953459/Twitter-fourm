interface FeedSkeletonProps {
  count?: number
}

function FeedSkeleton({ count = 3 }: FeedSkeletonProps) {
  return (
    <div className="feed-skeleton" role="status" aria-label="正在加载帖子">
      {Array.from({ length: count }, (_, index) => index).map((index) => (
        <div className="skeleton-post" key={index} aria-hidden="true">
          <span className="skeleton-avatar" />
          <div className="skeleton-post__body">
            <span className="skeleton-line skeleton-line--short" />
            <span className="skeleton-line" />
            <span className="skeleton-line skeleton-line--medium" />
          </div>
        </div>
      ))}
    </div>
  )
}

export default FeedSkeleton
