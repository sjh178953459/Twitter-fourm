import {
  CameraOutlined,
  CloseOutlined,
  EditOutlined,
} from '@ant-design/icons'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'

import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { useRequestCompose } from '@/app/useRequestCompose'
import BrandBubbles from '@/components/BrandBubbles'
import EmptyState from '@/components/EmptyState'
import FeedSkeleton from '@/components/FeedSkeleton'
import InlineError from '@/components/InlineError'
import PostCard from '@/components/PostCard'
import UserAvatar from '@/components/UserAvatar'
import ProfileImageEditor from '@/components/profile/ProfileImageEditor'
import { logout, updateProfile } from '@/features/auth/authSlice'
import {
  clearPostsError,
  fetchPosts,
} from '@/features/posts/postsSlice'
import { formatDate } from '@/utils/formatTime'
import {
  PROFILE_IMAGE_ACCEPT,
  validateProfileImageFile,
} from '@/utils/profileImage'
import type { ProfileImageKind } from '@/utils/profileImage'

interface EditorState {
  kind: ProfileImageKind
  previewUrl: string
}

function ProfilePage() {
  const dispatch = useAppDispatch()
  const user = useAppSelector((state) => state.auth.user)
  const { items, loading, fetchError, error } = useAppSelector(
    (state) => state.posts,
  )
  const requestCompose = useRequestCompose()

  const [editor, setEditor] = useState<EditorState | null>(null)
  const [pendingRemoval, setPendingRemoval] =
    useState<ProfileImageKind | null>(null)
  const [removing, setRemoving] = useState<ProfileImageKind | null>(
    null,
  )
  const [mediaError, setMediaError] = useState<string | null>(null)

  // 记录封面图当前地址的加载状态；换地址后自动重新开始加载
  const [coverLoadedUrl, setCoverLoadedUrl] = useState<string | null>(
    null,
  )
  const [coverFailedUrl, setCoverFailedUrl] = useState<string | null>(
    null,
  )

  const avatarInputRef = useRef<HTMLInputElement>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const cancelRemoveRef = useRef<HTMLButtonElement>(null)

  const coverUrl = user?.cover_url ?? null
  const showCoverImage =
    Boolean(coverUrl) && coverFailedUrl !== coverUrl
  const coverLoaded = showCoverImage && coverLoadedUrl === coverUrl

  // 关闭编辑器或离开页面时释放本地预览地址
  useEffect(() => {
    if (!editor) {
      return
    }
    return () => URL.revokeObjectURL(editor.previewUrl)
  }, [editor])

  // 出现移除确认条时，把焦点放到“取消”上
  useEffect(() => {
    if (pendingRemoval) {
      cancelRemoveRef.current?.focus()
    }
  }, [pendingRemoval])

  const closeEditor = useCallback(() => {
    setEditor(null)
  }, [])

  const openEditor = (kind: ProfileImageKind, file: File) => {
    const validationError = validateProfileImageFile(file)
    if (validationError) {
      setMediaError(validationError)
      return
    }

    setMediaError(null)
    setPendingRemoval(null)

    const next: EditorState = {
      kind,
      previewUrl: URL.createObjectURL(file),
    }
    setEditor(next)
  }

  const openFilePicker = (kind: ProfileImageKind) => {
    setMediaError(null)
    setPendingRemoval(null)
    if (kind === 'avatar') {
      avatarInputRef.current?.click()
    } else {
      coverInputRef.current?.click()
    }
  }

  const handleFileChange =
    (kind: ProfileImageKind) =>
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      // 清空值，下一次选择同一个文件也能触发 change
      event.target.value = ''
      if (file) {
        openEditor(kind, file)
      }
    }

  const handleRemove = async (kind: ProfileImageKind) => {
    if (removing) {
      return
    }

    setRemoving(kind)
    setMediaError(null)
    setPendingRemoval(null)

    const payload =
      kind === 'avatar'
        ? { avatar_url: null }
        : { cover_url: null }
    const result = await dispatch(updateProfile(payload))
    setRemoving(null)

    if (updateProfile.rejected.match(result)) {
      setMediaError(result.payload ?? '移除失败，请稍后重试')
    }
  }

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
            <div className="profile-cover">
              <BrandBubbles
                className={`profile-cover__art${coverLoaded ? ' profile-cover__art--hidden' : ''}`}
              />

              {showCoverImage && coverUrl ? (
                <img
                  className={`profile-cover__image${coverLoaded ? ' is-loaded' : ''}`}
                  src={coverUrl}
                  alt=""
                  decoding="async"
                  onLoad={() => setCoverLoadedUrl(coverUrl)}
                  onError={() => setCoverFailedUrl(coverUrl)}
                />
              ) : null}

              <div className="profile-cover__actions">
                <button
                  className="profile-cover__action"
                  type="button"
                  aria-label={
                    user.cover_url ? '更换背景图' : '设置背景图'
                  }
                  onClick={() => openFilePicker('cover')}
                  disabled={removing !== null}
                >
                  <EditOutlined aria-hidden="true" />
                  <span>
                    {user.cover_url ? '更换背景' : '设置背景'}
                  </span>
                </button>

                {user.cover_url ? (
                  <button
                    className="profile-cover__action profile-cover__action--remove"
                    type="button"
                    aria-label="移除背景图"
                    onClick={() => {
                      setMediaError(null)
                      setPendingRemoval('cover')
                    }}
                    disabled={removing !== null}
                  >
                    <CloseOutlined aria-hidden="true" />
                    <span>移除</span>
                  </button>
                ) : null}
              </div>
            </div>

            <div className="profile-body">
              <div className="profile-avatar-wrap">
                <button
                  className="profile-avatar-button"
                  type="button"
                  aria-label={user.avatar_url ? '更换头像' : '设置头像'}
                  title={user.avatar_url ? '更换头像' : '设置头像'}
                  onClick={() => openFilePicker('avatar')}
                  disabled={removing !== null}
                >
                  <UserAvatar
                    user={user}
                    size="lg"
                    className="profile-avatar"
                  />
                </button>
                <span
                  className="profile-avatar-badge"
                  aria-hidden="true"
                >
                  <CameraOutlined />
                </span>

                {user.avatar_url ? (
                  <button
                    className="profile-avatar-remove"
                    type="button"
                    aria-label="移除头像"
                    title="移除头像"
                    onClick={() => {
                      setMediaError(null)
                      setPendingRemoval('avatar')
                    }}
                    disabled={removing !== null}
                  >
                    <CloseOutlined aria-hidden="true" />
                  </button>
                ) : null}
              </div>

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

              {pendingRemoval ? (
                <div
                  className="profile-media-confirm"
                  role="group"
                  aria-label="移除图片确认"
                >
                  <span>
                    {pendingRemoval === 'avatar'
                      ? '移除当前头像？'
                      : '移除当前背景图？'}
                  </span>
                  <div className="profile-media-confirm__actions">
                    <button
                      ref={cancelRemoveRef}
                      className="app-button app-button--ghost app-button--small"
                      type="button"
                      onClick={() => setPendingRemoval(null)}
                      disabled={removing !== null}
                    >
                      取消
                    </button>
                    <button
                      className="app-button app-button--danger app-button--small"
                      type="button"
                      onClick={() => void handleRemove(pendingRemoval)}
                      disabled={removing !== null}
                    >
                      {removing === pendingRemoval ? '移除中…' : '移除'}
                    </button>
                  </div>
                </div>
              ) : null}

              {mediaError ? (
                <p className="profile-media-error" role="alert">
                  {mediaError}
                </p>
              ) : null}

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

            <input
              ref={avatarInputRef}
              type="file"
              accept={PROFILE_IMAGE_ACCEPT}
              hidden
              onChange={handleFileChange('avatar')}
            />
            <input
              ref={coverInputRef}
              type="file"
              accept={PROFILE_IMAGE_ACCEPT}
              hidden
              onChange={handleFileChange('cover')}
            />
          </section>

          {editor ? (
            <ProfileImageEditor
              key={`${editor.kind}-${editor.previewUrl}`}
              kind={editor.kind}
              previewUrl={editor.previewUrl}
              onClose={closeEditor}
            />
          ) : null}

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
