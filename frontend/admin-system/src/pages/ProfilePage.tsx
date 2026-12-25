import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { useRequestCompose } from '@/app/useRequestCompose'
import BrandBubbles from '@/components/BrandBubbles'
import EmptyState from '@/components/EmptyState'
import FeedSkeleton from '@/components/FeedSkeleton'
import InlineError from '@/components/InlineError'
import PostCard from '@/components/PostCard'
import UserAvatar from '@/components/UserAvatar'
import { logout } from '@/features/auth/authSlice'
import {
  clearPostsError,
  fetchPosts,
} from '@/features/posts/postsSlice'
import { formatDate } from '@/utils/formatTime'

function ProfilePage() {
  const dispatch = useAppDispatch()
  const user = useAppSelector((state) => state.auth.user)
  const { items, loading, fetchError, error } = useAppSelector(
    (state) => state.posts,
  )
  const requestCompose = useRequestCompose()

  const myPosts = user
    ? items.filter((post) => post.author.id === user.id)
    : []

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
        <h1>个人资料</h1>
      </header>

      {user ? (
        <>
          <section
            className="profile-card"
            aria-labelledby="profile-name"
          >
            <div className="profile-cover" aria-hidden="true">
              <BrandBubbles className="profile-cover__art" />
            </div>

            <div className="profile-body">
              <UserAvatar
                user={user}
                size="lg"
                className="profile-avatar"
              />
              <h2 id="profile-name" className="profile-name">
                {user.display_name || user.username}
              </h2>
              <p className="profile-handle">@{user.username}</p>
              <p
                className={
                  user.bio
                    ? 'profile-bio'
                    : 'profile-bio profile-bio--empty'
                }
              >
                {user.bio || '还没有填写个人简介。'}
              </p>

              <dl className="profile-meta">
                <div>
                  <dt>邮箱</dt>
                  <dd>{user.email}</dd>
                </div>
                <div>
                  <dt>加入时间</dt>
                  <dd>{formatDate(user.created_at)}</dd>
                </div>
              </dl>

              <div className="profile-actions">
                <button
                  className="app-button app-button--ghost"
                  type="button"
                  onClick={() => {
                    dispatch(logout())
                  }}
                >
                  退出登录
                </button>
              </div>
            </div>
          </section>

          <div className="profile-posts__header">
            <h2>我的帖子</h2>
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
          ) : myPosts.length === 0 ? (
            <EmptyState
              title="你还没有发过帖子"
              description="写下第一条，它会出现在这里。"
              actionLabel="写帖子"
              onAction={requestCompose}
            />
          ) : (
            <div className="post-list">
              {myPosts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          )}
        </>
      ) : (
        <div
          className="profile-loading"
          role="status"
          aria-label="正在加载个人资料"
        >
          <span
            className="skeleton-line skeleton-line--short"
            aria-hidden="true"
          />
          <span
            className="skeleton-line skeleton-line--medium"
            aria-hidden="true"
          />
        </div>
      )}
    </main>
  )
}

export default ProfilePage
