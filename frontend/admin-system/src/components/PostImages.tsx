import { useState } from 'react'

interface PostImagesProps {
  urls: string[]
  // 动态流用缩略图，详情页用原图；老数据没有缩略图时退回原图
  thumbnailUrls?: string[]
  variant?: 'feed' | 'detail'
}

interface PostImageItemProps {
  url: string
  thumbnailUrl: string
  index: number
  variant: 'feed' | 'detail'
}

function PostImageItem({
  url,
  thumbnailUrl,
  index,
  variant,
}: PostImageItemProps) {
  const [failed, setFailed] = useState(false)
  const [src, setSrc] = useState(
    variant === 'detail' ? url : thumbnailUrl || url,
  )

  const handleError = () => {
    // 缩略图加载失败时先退回原图，原图也失败才显示兜底文字
    if (src !== url) {
      setSrc(url)
      return
    }
    setFailed(true)
  }

  return (
    <a
      className="post-image"
      href={url}
      target="_blank"
      rel="noreferrer"
      aria-label={`查看第 ${index + 1} 张图片`}
    >
      {failed ? (
        <span className="post-image__fallback" aria-hidden="true">
          图片无法显示
        </span>
      ) : (
        <img
          src={src}
          alt={`帖子图片 ${index + 1}`}
          loading="lazy"
          decoding="async"
          onError={handleError}
        />
      )}
    </a>
  )
}

function PostImages({
  urls,
  thumbnailUrls = [],
  variant = 'feed',
}: PostImagesProps) {
  const visibleUrls = urls.slice(0, 4)

  if (visibleUrls.length === 0) {
    return null
  }

  const classes = [
    'post-images',
    `post-images--${visibleUrls.length}`,
    variant === 'detail' ? 'post-images--detail' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes}>
      {visibleUrls.map((url, index) => {
        const thumbnailUrl = thumbnailUrls[index] ?? url
        return (
          <PostImageItem
            key={`${url}-${thumbnailUrl}-${index}`}
            url={url}
            thumbnailUrl={thumbnailUrl}
            index={index}
            variant={variant}
          />
        )
      })}
    </div>
  )
}

export default PostImages
