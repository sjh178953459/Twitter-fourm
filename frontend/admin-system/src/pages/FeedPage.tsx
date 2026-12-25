import { PlusOutlined } from '@ant-design/icons'
import { Link, useSearchParams } from 'react-router-dom'

import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { useRequestCompose } from '@/app/useRequestCompose'
import EmptyState from '@/components/EmptyState'
import FeedSkeleton from '@/components/FeedSkeleton'
import InlineError from '@/components/InlineError'
import PostCard from '@/components/PostCard'
import PostComposer from '@/components/PostComposer'
import {
  clearPostsError,
  fetchPosts,
} from '@/features/posts/postsSlice'

function FeedPage() {
  const dispatch = useAppDispatch()
  const user = useAppSelector((state) => state.auth.user)
  const { items, loading, fetchError, error } = useAppSelector(
    (state) => state.posts,
  )
  const [searchParams] = useSearchParams()
  const requestCompose = useRequestCompose()

  const isMine = searchParams.get('tab') === 'mine'
  const visibleItems = isMine
    ? user
      ? items.filter((post) => post.author.id === user.id)
      : []
    : items

  const retry = () => {
    dispatch(clearPostsError())
    void dispatch(fetchPosts())
  }

  const showSkeleton = loading && items.length === 0
  const showLoadFailure =
    !loading && Boolean(fetchError) && items.length === 0

  return (
    <main id="main-content" className="page">
      <header className="page-header page-header--tabs">
        <h1 className="sr-only">首页动态</h1>

        <div
          className="feed-tabs"
          role="group"
          aria-label="筛选动态"
        >
          <Link
            to="/"
            className={isMine ? 'feed-tab' : 'feed-tab is-active'}
            aria-current={isMine ? undefined : 'page'}
          >
            全部
          </Link>
          <Link
            to="/?tab=mine"
            className={isMine ? 'feed-tab is-active' : 'feed-tab'}
            aria-current={isMine ? 'page' : undefined}
          >
            我的
          </Link>
        </div>

        <button
          className="page-header__action"
          type="button"
          aria-label="写帖子"
          title="写帖子"
          onClick={requestCompose}
        >
          <PlusOutlined aria-hidden="true" />
        </button>
      </header>

      <PostComposer />

      {error ? (
        <InlineError
          message={error}
          onDismiss={() => dispatch(clearPostsError())}
        />
      ) : null}

      {showSkeleton ? (
        <FeedSkeleton />
      ) : showLoadFailure ? (
        <EmptyState
          title="动态没有加载出来"
          description={fetchError ?? '请稍后重试。'}
          actionLabel="重试"
          onAction={retry}
        />
      ) : visibleItems.length === 0 ? (
        isMine ? (
          <EmptyState
            title="你还没有发过帖子"
            description="写下第一条，它会出现在这里。"
            actionLabel="写帖子"
            onAction={requestCompose}
          />
        ) : (
          <EmptyState
            title="这里还很安静"
            description="发第一条帖子，让讨论开始。"
            actionLabel="写帖子"
            onAction={requestCompose}
          />
        )
      ) : (
        <div className="post-list">
          {visibleItems.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </main>
  )
}

export default FeedPage
