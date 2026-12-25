import { useMemo } from 'react'
import { Link } from 'react-router-dom'

import { useAppSelector } from '@/app/hooks'
import { useRequestCompose } from '@/app/useRequestCompose'
import BrandBubbles from '@/components/BrandBubbles'
import SearchForm from '@/components/SearchForm'
import UserAvatar from '@/components/UserAvatar'
import type { Post } from '@/types'

interface TopicSummary {
  tag: string
  count: number
}

interface AuthorSummary {
  author: Post['author']
  count: number
}

function collectTopics(posts: Post[]): TopicSummary[] {
  const topics = new Map<string, TopicSummary>()

  for (const post of posts) {
    const tags = post.content.match(/#[\p{L}\p{N}_]+/gu) ?? []

    for (const tag of tags) {
      const key = tag.toLowerCase()
      const existing = topics.get(key)

      topics.set(key, {
        tag: existing?.tag ?? tag,
        count: (existing?.count ?? 0) + 1,
      })
    }
  }

  return [...topics.values()]
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'zh-CN'))
    .slice(0, 5)
}

function collectAuthors(posts: Post[]): AuthorSummary[] {
  const authors = new Map<number, AuthorSummary>()

  for (const post of posts) {
    const existing = authors.get(post.author.id)

    authors.set(post.author.id, {
      author: post.author,
      count: (existing?.count ?? 0) + 1,
    })
  }

  return [...authors.values()]
    .sort(
      (a, b) =>
        b.count - a.count || a.author.username.localeCompare(b.author.username),
    )
    .slice(0, 5)
}

function AppRightRail() {
  const items = useAppSelector((state) => state.posts.items)
  const loading = useAppSelector((state) => state.posts.loading)
  const requestCompose = useRequestCompose()

  const topics = useMemo(() => collectTopics(items), [items])
  const authors = useMemo(() => collectAuthors(items), [items])

  return (
    <aside className="app-right-rail" aria-label="发现">
      <div className="app-right-rail__search">
        <SearchForm />
      </div>

      <section
        className="rail-card rail-card--welcome"
        aria-labelledby="rail-welcome-title"
      >
        <BrandBubbles className="rail-card__art" />
        <h2 id="rail-welcome-title">按时间，不按热度</h2>
        <p>FORUM 的新帖子排在最前面。想说什么，直接发。</p>
        <button
          className="app-button app-button--primary rail-card__cta"
          type="button"
          onClick={requestCompose}
        >
          写帖子
        </button>
      </section>

      <section className="rail-card" aria-labelledby="rail-topics-title">
        <header className="rail-card__header">
          <h2 id="rail-topics-title">热门话题</h2>
          <span className="rail-card__hint">来自最近动态</span>
        </header>

        {topics.length > 0 ? (
          <ol className="rail-list">
            {topics.map((topic) => (
              <li key={topic.tag}>
                <Link
                  className="rail-topic"
                  to={`/explore?q=${encodeURIComponent(topic.tag)}`}
                >
                  <span className="rail-topic__kind">话题</span>
                  <span className="rail-topic__tag">{topic.tag}</span>
                  <span className="rail-topic__meta">
                    {topic.count} 条帖子
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="rail-card__empty">
            {loading
              ? '正在加载…'
              : '还没有话题。发帖时带上 #话题 试试。'}
          </p>
        )}
      </section>

      <section className="rail-card" aria-labelledby="rail-authors-title">
        <header className="rail-card__header">
          <h2 id="rail-authors-title">活跃作者</h2>
          <span className="rail-card__hint">最近发帖的人</span>
        </header>

        {authors.length > 0 ? (
          <ul className="rail-list">
            {authors.map(({ author, count }) => (
              <li key={author.id}>
                <Link
                  className="rail-author"
                  to={`/explore?q=${encodeURIComponent(`@${author.username}`)}`}
                >
                  <UserAvatar user={author} size="sm" />
                  <span className="rail-author__text">
                    <strong>{author.display_name || author.username}</strong>
                    <span>
                      @{author.username} · {count} 条帖子
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rail-card__empty">
            {loading ? '正在加载…' : '还没有人发帖。'}
          </p>
        )}
      </section>
    </aside>
  )
}

export default AppRightRail
