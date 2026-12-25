import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'

import { useAppDispatch, useAppSelector } from '@/app/hooks'
import UserAvatar from '@/components/UserAvatar'
import {
  consumeComposeFocus,
  createPost,
} from '@/features/posts/postsSlice'

// 和后端 PostCreate 的 max_length 保持一致
const MAX_CONTENT_LENGTH = 500

function PostComposer() {
  const dispatch = useAppDispatch()
  const submitting = useAppSelector((state) => state.posts.submitting)
  const composeFocus = useAppSelector((state) => state.posts.composeFocus)
  const user = useAppSelector((state) => state.auth.user)

  const [content, setContent] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const trimmed = content.trim()

  // 侧边栏的“发帖”按钮可能先跳回首页，再通过这个计数把焦点交给输入框
  useEffect(() => {
    if (composeFocus === 0) {
      return
    }

    const textarea = textareaRef.current
    if (!textarea) {
      return
    }

    textarea.focus({ preventScroll: true })
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    textarea.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'center',
    })

    dispatch(consumeComposeFocus())
  }, [composeFocus, dispatch])

  // 输入时让输入框随内容自动变高，超过最大高度后改为内部滚动
  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) {
      return
    }

    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`
  }, [content])

  const handleSubmit = async () => {
    if (!trimmed || submitting) {
      return
    }

    const result = await dispatch(createPost({ content: trimmed }))

    // 只有发布成功才清空输入框；失败时保留内容让用户重试
    if (createPost.fulfilled.match(result)) {
      setContent('')
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      void handleSubmit()
    }
  }

  return (
    <section className="composer" aria-label="写帖子">
      <div className="composer__avatar">
        {user ? (
          <UserAvatar user={user} size="md" />
        ) : (
          <span className="composer__avatar-placeholder" aria-hidden="true" />
        )}
      </div>

      <div className="composer__body">
        <label className="sr-only" htmlFor="post-composer">
          帖子内容
        </label>
        <textarea
          id="post-composer"
          ref={textareaRef}
          className="composer__input"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="写下你的想法…"
          maxLength={MAX_CONTENT_LENGTH}
          rows={2}
          disabled={submitting}
        />

        <div className="composer__footer">
          {content.length > 0 ? (
            <span className="composer__count">
              {content.length}/{MAX_CONTENT_LENGTH}
            </span>
          ) : (
            <span className="composer__count" />
          )}

          <button
            className="app-button app-button--primary composer__submit"
            type="button"
            onClick={() => void handleSubmit()}
            disabled={!trimmed || submitting}
          >
            {submitting ? '发布中…' : '发帖'}
          </button>
        </div>
      </div>
    </section>
  )
}

export default PostComposer
