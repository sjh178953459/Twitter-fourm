import {
  DeleteOutlined,
  HeartFilled,
  HeartOutlined,
  MessageOutlined,
} from '@ant-design/icons'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { useAppDispatch, useAppSelector } from '@/app/hooks'
import PostImages from '@/components/PostImages'
import UserAvatar from '@/components/UserAvatar'
import {
  deletePost,
  togglePostLike,
} from '@/features/posts/postsSlice'
import type { Post } from '@/types'
import { formatRelativeTime, formatTime } from '@/utils/formatTime'

interface PostCardProps {
  post: Post
  variant?: 'feed' | 'detail'
  onDeleted?: () => void
}

function PostCard({
  post,
  variant = 'feed',
  onDeleted,
}: PostCardProps) {
  const dispatch = useAppDispatch()
  const currentUser = useAppSelector((state) => state.auth.user)
  const liking = useAppSelector((state) =>
    state.posts.likingPostIds.includes(post.id),
  )

  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const deleteButtonRef = useRef<HTMLButtonElement>(null)
  const cancelButtonRef = useRef<HTMLButtonElement>(null)

  // 只有作者本人能看到删除按钮；后端还会再检查一次
  const isAuthor = currentUser?.id === post.author.id
  const displayName = post.author.display_name || post.author.username

  // 打开确认条时把焦点交给“取消”，避免键盘用户丢失位置
  useEffect(() => {
    if (confirming) {
      cancelButtonRef.current?.focus()
    }
  }, [confirming])

  const handleCancel = () => {
    if (deleting) {
      return
    }

    setConfirming(false)
    requestAnimationFrame(() => deleteButtonRef.current?.focus())
  }

  const handleDelete = async () => {
    if (deleting) {
      return
    }

    setDeleting(true)
    const result = await dispatch(deletePost(post.id))

    // 成功时帖子会从列表里被移除，组件随即卸载；
    // 详情页可以传 onDeleted 回到首页
    if (deletePost.fulfilled.match(result)) {
      onDeleted?.()
      return
    }

    setDeleting(false)
  }

  const handleLike = () => {
    if (liking) {
      return
    }

    void dispatch(
      togglePostLike({
        postId: post.id,
        liked: !post.liked_by_me,
      }),
    )
  }

  return (
    <article
      className={`post${variant === 'detail' ? ' post--detail' : ''}`}
      aria-labelledby={`post-author-${post.id}`}
    >
      <UserAvatar
        user={post.author}
        size="md"
        className="post__avatar"
      />

      <div className="post__body">
        <header className="post__meta">
          <div className="post__who">
            <span
              className="post__author"
              id={`post-author-${post.id}`}
            >
              {displayName}
            </span>
            <span className="post__handle">@{post.author.username}</span>
            <span className="post__sep" aria-hidden="true">
              ·
            </span>
            {variant === 'detail' ? (
              <time
                className="post__time"
                dateTime={post.created_at}
                title={formatTime(post.created_at)}
              >
                {formatRelativeTime(post.created_at)}
              </time>
            ) : (
              <Link
                className="post__time post__time-link"
                to={`/posts/${post.id}`}
                title={formatTime(post.created_at)}
                aria-label={`查看帖子详情，${formatRelativeTime(post.created_at)}`}
              >
                <time dateTime={post.created_at}>
                  {formatRelativeTime(post.created_at)}
                </time>
              </Link>
            )}
          </div>

          {isAuthor ? (
            <button
              ref={deleteButtonRef}
              className="post__delete"
              type="button"
              aria-label="删除帖子"
              title="删除帖子"
              aria-expanded={confirming}
              onClick={() => setConfirming(true)}
              disabled={deleting}
            >
              <DeleteOutlined aria-hidden="true" />
            </button>
          ) : null}
        </header>

        {post.content ? (
          <p className="post__content">{post.content}</p>
        ) : null}

        <PostImages
          urls={post.image_urls}
          thumbnailUrls={post.image_thumbnail_urls}
          variant={variant}
        />

        <div className="post__actions">
          <button
            className={`post-action${post.liked_by_me ? ' is-liked' : ''}`}
            type="button"
            aria-label={`${post.liked_by_me ? '取消点赞' : '点赞'}，当前 ${post.like_count} 个赞`}
            aria-pressed={post.liked_by_me}
            aria-busy={liking}
            onClick={handleLike}
            disabled={liking}
          >
            {post.liked_by_me ? (
              <HeartFilled aria-hidden="true" />
            ) : (
              <HeartOutlined aria-hidden="true" />
            )}
            <span>{post.like_count}</span>
          </button>

          {variant === 'detail' ? (
            <a
              className="post-action"
              href="#comments"
              aria-label={`查看 ${post.comment_count} 条评论`}
            >
              <MessageOutlined aria-hidden="true" />
              <span>{post.comment_count}</span>
            </a>
          ) : (
            <Link
              className="post-action"
              to={`/posts/${post.id}#comments`}
              aria-label={`查看 ${post.comment_count} 条评论`}
            >
              <MessageOutlined aria-hidden="true" />
              <span>{post.comment_count}</span>
            </Link>
          )}
        </div>

        {confirming ? (
          <div className="post__confirm">
            <span>删除这条帖子？</span>
            <div className="post__confirm-actions">
              <button
                ref={cancelButtonRef}
                className="app-button app-button--ghost app-button--small"
                type="button"
                onClick={handleCancel}
                disabled={deleting}
              >
                取消
              </button>
              <button
                className="app-button app-button--danger app-button--small"
                type="button"
                onClick={() => void handleDelete()}
                disabled={deleting}
              >
                {deleting ? '删除中…' : '删除'}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </article>
  )
}

export default PostCard
