import { ArrowLeftOutlined } from '@ant-design/icons'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'

import { useAppDispatch, useAppSelector } from '@/app/hooks'
import CommentList from '@/components/CommentList'
import EmptyState from '@/components/EmptyState'
import FeedSkeleton from '@/components/FeedSkeleton'
import InlineError from '@/components/InlineError'
import PostCard from '@/components/PostCard'
import UserAvatar from '@/components/UserAvatar'
import {
  clearCommentsError,
  createComment,
  deleteComment,
  fetchComments,
} from '@/features/comments/commentsSlice'
import {
  adjustPostCommentCount,
  clearPostsError,
  fetchPostDetail,
} from '@/features/posts/postsSlice'

const MAX_COMMENT_LENGTH = 500

function PostDetailPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { postId: postIdParam } = useParams()

  const postId = Number(postIdParam)
  const isValidPostId = Number.isInteger(postId) && postId > 0

  const user = useAppSelector((state) => state.auth.user)
  const {
    activePost,
    detailPostId,
    detailError,
    error: postError,
  } = useAppSelector((state) => state.posts)
  const {
    postId: commentsPostId,
    items: allComments,
    loading: commentsLoading,
    submitting: commentSubmitting,
    fetchError: commentsFetchError,
    error: commentError,
  } = useAppSelector((state) => state.comments)

  const post = activePost?.id === postId ? activePost : null
  const comments =
    commentsPostId === postId ? allComments : []
  const commentActionError =
    commentsPostId === postId ? commentError : null
  const commentLoadError =
    commentsPostId === postId ? commentsFetchError : null
  const commentsAreLoading =
    commentsPostId !== postId || commentsLoading
  const loadedPostId = post?.id

  const [content, setContent] = useState('')
  const [deletingCommentId, setDeletingCommentId] = useState<number | null>(
    null,
  )

  const commentInputRef = useRef<HTMLTextAreaElement>(null)
  const trimmed = content.trim()

  // 进入详情页时分别加载帖子和评论
  useEffect(() => {
    if (!isValidPostId) {
      return
    }

    void dispatch(fetchPostDetail(postId))
    void dispatch(fetchComments(postId))
  }, [dispatch, isValidPostId, postId])

  // 评论输入框随内容自动变高，最大 160px
  useEffect(() => {
    const textarea = commentInputRef.current
    if (!textarea) {
      return
    }

    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`
  }, [content])

  // 从动态流点击“评论”进入时，滚动到评论区并聚焦输入框
  useEffect(() => {
    if (location.hash !== '#comments' || loadedPostId === undefined) {
      return
    }

    const frame = requestAnimationFrame(() => {
      const section = document.getElementById('comments')
      const input = commentInputRef.current
      const reduceMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches

      section?.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'start',
      })
      input?.focus({ preventScroll: true })
    })

    return () => cancelAnimationFrame(frame)
  }, [loadedPostId, location.hash])

  const handleBack = () => {
    // location.key 为 default 说明是直接打开的链接，此时回首页更安全
    if (location.key !== 'default') {
      navigate(-1)
    } else {
      navigate('/')
    }
  }

  const retryLoad = () => {
    void dispatch(fetchPostDetail(postId))
    void dispatch(fetchComments(postId))
  }

  const retryComments = () => {
    void dispatch(fetchComments(postId))
  }

  const submitComment = async () => {
    if (!post || !trimmed || commentSubmitting) {
      return
    }

    const result = await dispatch(
      createComment({ postId: post.id, content: trimmed }),
    )

    // 成功后清空输入框，并同步帖子上的评论数
    if (createComment.fulfilled.match(result)) {
      setContent('')
      dispatch(
        adjustPostCommentCount({ postId: post.id, delta: 1 }),
      )
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void submitComment()
  }

  const handleCommentKeyDown = (
    event: KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      void submitComment()
    }
  }

  const handleDeleteComment = async (commentId: number) => {
    if (!post || deletingCommentId !== null) {
      return
    }

    setDeletingCommentId(commentId)
    const result = await dispatch(
      deleteComment({ postId: post.id, commentId }),
    )

    if (deleteComment.fulfilled.match(result)) {
      dispatch(
        adjustPostCommentCount({ postId: post.id, delta: -1 }),
      )
    }

    setDeletingCommentId(null)
  }

  return (
    <main id="main-content" className="page">
      <header className="page-header page-header--detail">
        <button
          className="page-header__back"
          type="button"
          aria-label="返回"
          title="返回"
          onClick={handleBack}
        >
          <ArrowLeftOutlined aria-hidden="true" />
        </button>
        <h1>帖子</h1>
      </header>

      {!isValidPostId ? (
        <EmptyState
          title="找不到这条帖子"
          description="这个帖子地址无效。"
          actionLabel="回到首页"
          onAction={() => navigate('/')}
        />
      ) : post ? (
        <>
          {postError ? (
            <InlineError
              message={postError}
              onDismiss={() => dispatch(clearPostsError())}
            />
          ) : null}

          <PostCard
            post={post}
            variant="detail"
            onDeleted={() => navigate('/')}
          />

          <section
            className="comments"
            id="comments"
            aria-labelledby="comments-title"
          >
            <div className="comments__header">
              <h2 id="comments-title">
                评论{' '}
                <span className="comments__count">
                  {post.comment_count}
                </span>
              </h2>
            </div>

            {commentActionError ? (
              <InlineError
                message={commentActionError}
                onDismiss={() => dispatch(clearCommentsError())}
              />
            ) : null}

            <form className="comment-composer" onSubmit={handleSubmit}>
              <div className="comment-composer__avatar">
                {user ? (
                  <UserAvatar user={user} size="md" />
                ) : (
                  <span
                    className="composer__avatar-placeholder"
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="comment-composer__body">
                <label className="sr-only" htmlFor="comment-input">
                  评论内容
                </label>
                <textarea
                  id="comment-input"
                  ref={commentInputRef}
                  className="comment-composer__input"
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  onKeyDown={handleCommentKeyDown}
                  placeholder="写下你的评论…"
                  maxLength={MAX_COMMENT_LENGTH}
                  rows={2}
                  disabled={commentSubmitting}
                />

                <div className="comment-composer__footer">
                  {content.length > 0 ? (
                    <span className="comment-composer__count">
                      {content.length}/{MAX_COMMENT_LENGTH}
                    </span>
                  ) : (
                    <span className="comment-composer__count" />
                  )}

                  <button
                    className="app-button app-button--primary app-button--small"
                    type="submit"
                    disabled={!trimmed || commentSubmitting}
                  >
                    {commentSubmitting ? '发送中…' : '发表评论'}
                  </button>
                </div>
              </div>
            </form>

            {commentLoadError && comments.length === 0 ? (
              <div className="comments__error" role="alert">
                <p>{commentLoadError}</p>
                <button
                  className="app-button app-button--ghost app-button--small"
                  type="button"
                  onClick={retryComments}
                >
                  重试
                </button>
              </div>
            ) : (
              <CommentList
                comments={comments}
                loading={commentsAreLoading}
                deletingId={deletingCommentId}
                onDelete={(commentId) => {
                  void handleDeleteComment(commentId)
                }}
              />
            )}
          </section>
        </>
      ) : detailError && detailPostId === postId ? (
        <EmptyState
          title={
            detailError === '帖子不存在'
              ? '找不到这条帖子'
              : '帖子没有加载出来'
          }
          description={
            detailError === '帖子不存在'
              ? '它可能已被删除，或者链接有误。'
              : detailError
          }
          actionLabel={
            detailError === '帖子不存在' ? '回到首页' : '重试'
          }
          onAction={
            detailError === '帖子不存在'
              ? () => navigate('/')
              : retryLoad
          }
        />
      ) : (
        <FeedSkeleton count={1} />
      )}
    </main>
  )
}

export default PostDetailPage
