import { DeleteOutlined } from '@ant-design/icons'
import { useEffect, useRef, useState } from 'react'

import { useAppDispatch, useAppSelector } from '@/app/hooks'
import UserAvatar from '@/components/UserAvatar'
import { deletePost } from '@/features/posts/postsSlice'
import type { Post } from '@/types'
import { formatRelativeTime, formatTime } from '@/utils/formatTime'

interface PostCardProps {
  post: Post
}

function PostCard({ post }: PostCardProps) {
  const dispatch = useAppDispatch()
  const currentUser = useAppSelector((state) => state.auth.user)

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
    // 只有失败时才需要把按钮恢复成可点击状态
    if (deletePost.rejected.match(result)) {
      setDeleting(false)
    }
  }

  return (
    <article
      className="post"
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
            <time
              className="post__time"
              dateTime={post.created_at}
              title={formatTime(post.created_at)}
            >
              {formatRelativeTime(post.created_at)}
            </time>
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

        <p className="post__content">{post.content}</p>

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
