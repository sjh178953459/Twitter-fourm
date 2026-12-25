import { useState } from 'react'

interface PostImagesProps {
  urls: string[]
  variant?: 'feed' | 'detail'
}

interface PostImageItemProps {
  url: string
  index: number
}

function PostImageItem({ url, index }: PostImageItemProps) {
  const [failed, setFailed] = useState(false)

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
          src={url}
          alt={`帖子图片 ${index + 1}`}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      )}
    </a>
  )
}

function PostImages({ urls, variant = 'feed' }: PostImagesProps) {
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
      {visibleUrls.map((url, index) => (
        <PostImageItem key={`${url}-${index}`} url={url} index={index} />
      ))}
    </div>
  )
}

export default PostImages
