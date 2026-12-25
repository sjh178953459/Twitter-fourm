import { useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { useRequestCompose } from '@/app/useRequestCompose'
import EmptyState from '@/components/EmptyState'
import FeedSkeleton from '@/components/FeedSkeleton'
import InlineError from '@/components/InlineError'
import PostCard from '@/components/PostCard'
import SearchForm from '@/components/SearchForm'
import {
  clearPostsError,
  fetchPosts,
} from '@/features/posts/postsSlice'
import type { Post } from '@/types'

// 搜索规则：@开头找作者，其余按帖子内容 / 作者名匹配
function filterPosts(posts: Post[], rawQuery: string): Post[] {
  const query = rawQuery.trim().toLowerCase()

  if (!query) {
    return posts
  }

  if (query.startsWith('@')) {
    const handle = query.slice(1)
    if (!handle) {
      return posts
    }

    return posts.filter(
      (post) =>
        post.author.username.toLowerCase().includes(handle) ||
        post.author.display_name.toLowerCase().includes(handle),
    )
  }

  return posts.filter(
    (post) =>
      post.content.toLowerCase().includes(query) ||
      post.author.username.toLowerCase().includes(query) ||
      post.author.display_name.toLowerCase().includes(query),
  )
}

function ExplorePage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const requestCompose = useRequestCompose()

  const query = searchParams.get('q')?.trim() ?? ''
  const { items, loading, fetchError, error } = useAppSelector(
    (state) => state.posts,
  )

  const visibleItems = useMemo(
    () => filterPosts(items, query),
    [items, query],
  )

  const retry = () => {
    dispatch(clearPostsError())
    void dispatch(fetchPosts())
  }

  const showSkeleton = loading && items.length === 0
  const showLoadFailure =
    !loading && Boolean(fetchError) && items.length === 0

  return (
    <main id="main-content" className="page">
      <header className="page-header page-header--title">
        <h1>探索</h1>
      </header>

      <div className="explore-search">
        {/* 右栏在桌面显示搜索框；窄屏隐藏右栏，这里补一个页面内搜索框 */}
        <div className="explore-search__form">
          <SearchForm className="search-form--page" />
        </div>
        <p className="explore-summary">
          {query
            ? `搜索 “${query}”`
            : '最近发布的帖子'}
        </p>
      </div>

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
          title="帖子没有加载出来"
          description={fetchError ?? '请稍后重试。'}
          actionLabel="重试"
          onAction={retry}
        />
      ) : visibleItems.length === 0 ? (
        query ? (
          <EmptyState
            title="没有找到相关帖子"
            description="换个关键词，或者发一条你想要的讨论。"
            actionLabel="清除搜索"
            onAction={() => navigate('/explore')}
          />
        ) : (
          <EmptyState
            title="这里还没有帖子"
            description="发布第一条帖子，让讨论开始。"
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

export default ExplorePage
