import {
  DeleteOutlined,
  HeartFilled,
  HeartOutlined,
} from '@ant-design/icons'
import { useEffect, useRef, useState } from 'react'

import { useAppDispatch, useAppSelector } from '@/app/hooks'
import BrandBubbles from '@/components/BrandBubbles'
import UserAvatar from '@/components/UserAvatar'
import { toggleCommentLike } from '@/features/comments/commentsSlice'
import type { Comment } from '@/types'
import { formatRelativeTime, formatTime } from '@/utils/formatTime'

interface CommentListProps {
  comments: Comment[]
  loading: boolean
  deletingId: number | null
  onDelete: (commentId: number) => void
}

interface CommentItemProps {
  comment: Comment
  currentUserId: number | null
  deletingId: number | null
  onDelete: (commentId: number) => void
  liking: boolean
  onToggleLike: () => void
}

function CommentItem({
  comment,
  currentUserId,
  deletingId,
  onDelete,
  liking,
  onToggleLike,
}: CommentItemProps) {
  const [confirming, setConfirming] = useState(false)
  const deleteButtonRef = useRef<HTMLButtonElement>(null)
  const cancelButtonRef = useRef<HTMLButtonElement>(null)

  const isOwn = currentUserId === comment.author.id
  const deleting = deletingId === comment.id
  const displayName =
    comment.author.display_name || comment.author.username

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

  const handleConfirm = () => {
    if (deleting) {
      return
    }

    setConfirming(false)
    onDelete(comment.id)
  }

  return (
    <article
      className="comment"
      aria-labelledby={`comment-author-${comment.id}`}
    >
      <UserAvatar
        user={comment.author}
        size="sm"
        className="comment__avatar"
      />

      <div className="comment__body">
        <header className="comment__meta">
          <div className="comment__who">
            <span
              className="comment__author"
              id={`comment-author-${comment.id}`}
            >
              {displayName}
            </span>
            <span className="comment__handle">
              @{comment.author.username}
            </span>
            <span className="comment__sep" aria-hidden="true">
              ·
            </span>
            <time
              className="comment__time"
              dateTime={comment.created_at}
              title={formatTime(comment.created_at)}
            >
              {formatRelativeTime(comment.created_at)}
            </time>
          </div>

          {isOwn ? (
            <button
              ref={deleteButtonRef}
              className="comment__delete"
              type="button"
              aria-label="删除评论"
              title="删除评论"
              aria-expanded={confirming}
              onClick={() => setConfirming(true)}
              disabled={deleting}
            >
              <DeleteOutlined aria-hidden="true" />
            </button>
          ) : null}
        </header>

        <p className="comment__content">{comment.content}</p>

        <div className="comment__actions">
          <button
            className={`comment-like${comment.liked_by_me ? ' is-liked' : ''}`}
            type="button"
            aria-label={`${comment.liked_by_me ? '取消点赞' : '点赞'}，当前 ${comment.like_count} 个赞`}
            aria-pressed={comment.liked_by_me}
            aria-busy={liking}
            onClick={onToggleLike}
            disabled={liking || deleting}
          >
            {comment.liked_by_me ? (
              <HeartFilled aria-hidden="true" />
            ) : (
              <HeartOutlined aria-hidden="true" />
            )}
            <span>{comment.like_count}</span>
          </button>
        </div>

        {confirming ? (
          <div className="comment__confirm">
            <span>删除这条评论？</span>
            <div className="comment__confirm-actions">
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
                onClick={handleConfirm}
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

function CommentList({
  comments,
  loading,
  deletingId,
  onDelete,
}: CommentListProps) {
  const dispatch = useAppDispatch()
  const currentUser = useAppSelector((state) => state.auth.user)
  const likingCommentIds = useAppSelector(
    (state) => state.comments.likingCommentIds,
  )

  if (loading && comments.length === 0) {
    return (
      <div
        className="comment-skeleton-list"
        role="status"
        aria-label="正在加载评论"
      >
        {[0, 1].map((index) => (
          <div className="comment-skeleton" key={index} aria-hidden="true">
            <span className="skeleton-avatar skeleton-avatar--sm" />
            <div className="comment-skeleton__body">
              <span className="skeleton-line skeleton-line--short" />
              <span className="skeleton-line skeleton-line--medium" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (comments.length === 0) {
    return (
      <div className="comments__empty">
        <BrandBubbles className="comments__empty-art" />
        <p>还没有评论，来写第一条。</p>
      </div>
    )
  }

  return (
    <div className="comment-list">
      {comments.map((comment) => (
        <CommentItem
          key={comment.id}
          comment={comment}
          currentUserId={currentUser?.id ?? null}
          deletingId={deletingId}
          onDelete={onDelete}
          liking={likingCommentIds.includes(comment.id)}
          onToggleLike={() => {
            void dispatch(
              toggleCommentLike({
                postId: comment.post_id,
                commentId: comment.id,
                liked: !comment.liked_by_me,
              }),
            )
          }}
        />
      ))}
    </div>
  )
}

export default CommentList
