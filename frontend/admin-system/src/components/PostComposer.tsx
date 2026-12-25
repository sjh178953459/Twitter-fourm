import { CloseOutlined, PictureOutlined } from '@ant-design/icons'
import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, KeyboardEvent } from 'react'

import { uploadImageApi } from '@/api/media'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import UserAvatar from '@/components/UserAvatar'
import {
  consumeComposeFocus,
  createPost,
} from '@/features/posts/postsSlice'
import { getApiErrorMessage } from '@/utils/apiError'

// 和后端 PostCreate / 上传接口的限制保持一致
const MAX_CONTENT_LENGTH = 500
const MAX_IMAGES = 4
const MAX_IMAGE_MB = 5
const MAX_IMAGE_BYTES = MAX_IMAGE_MB * 1024 * 1024
const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
])
const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif'

interface ComposerImage {
  id: string
  file: File
  previewUrl: string
  url: string | null
  status: 'uploading' | 'done' | 'error'
  error: string | null
}

function createImageId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function PostComposer() {
  const dispatch = useAppDispatch()
  const submitting = useAppSelector((state) => state.posts.submitting)
  const composeFocus = useAppSelector((state) => state.posts.composeFocus)
  const user = useAppSelector((state) => state.auth.user)

  const [content, setContent] = useState('')
  const [images, setImages] = useState<ComposerImage[]>([])
  const [uploadError, setUploadError] = useState<string | null>(null)

  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const imagesRef = useRef<ComposerImage[]>([])

  const trimmed = content.trim()
  const hasUploadingImage = images.some(
    (image) => image.status === 'uploading',
  )
  const hasFailedImage = images.some((image) => image.status === 'error')
  const imageError =
    uploadError ??
    (hasFailedImage ? '有图片上传失败，请移除后再发布' : null)
  const canSubmit =
    !submitting &&
    !hasUploadingImage &&
    !hasFailedImage &&
    (trimmed.length > 0 || images.length > 0)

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

  // 卸载时释放还没释放的本地预览地址
  useEffect(() => {
    imagesRef.current = images
  }, [images])

  useEffect(
    () => () => {
      for (const image of imagesRef.current) {
        URL.revokeObjectURL(image.previewUrl)
      }
    },
    [],
  )

  const uploadImage = async (image: ComposerImage) => {
    try {
      const { url } = await uploadImageApi(image.file)
      setImages((previous) =>
        previous.map((item) =>
          item.id === image.id
            ? { ...item, url, status: 'done', error: null }
            : item,
        ),
      )
    } catch (error) {
      setImages((previous) =>
        previous.map((item) =>
          item.id === image.id
            ? {
                ...item,
                status: 'error',
                error: getApiErrorMessage(error),
              }
            : item,
        ),
      )
    }
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? [])
    // 清空 input，下一次选择同一个文件也能触发 change
    event.target.value = ''

    if (selected.length === 0) {
      return
    }

    const remaining = MAX_IMAGES - images.length
    if (remaining <= 0) {
      setUploadError(`最多只能上传 ${MAX_IMAGES} 张图片`)
      return
    }

    const messages: string[] = []
    if (selected.length > remaining) {
      messages.push(`最多只能上传 ${MAX_IMAGES} 张图片`)
    }

    const validFiles: File[] = []
    let hasInvalidType = false
    let hasTooLargeFile = false

    for (const file of selected.slice(0, remaining)) {
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        hasInvalidType = true
        continue
      }
      if (file.size > MAX_IMAGE_BYTES) {
        hasTooLargeFile = true
        continue
      }
      validFiles.push(file)
    }

    if (hasInvalidType) {
      messages.push('只支持 JPG、PNG、WebP 或 GIF 图片')
    }
    if (hasTooLargeFile) {
      messages.push(`单张图片不能超过 ${MAX_IMAGE_MB}MB`)
    }
    setUploadError(messages.length > 0 ? messages.join('；') : null)

    const newImages: ComposerImage[] = validFiles.map((file) => ({
      id: createImageId(),
      file,
      previewUrl: URL.createObjectURL(file),
      url: null,
      status: 'uploading',
      error: null,
    }))

    if (newImages.length === 0) {
      return
    }

    setImages((previous) => [...previous, ...newImages])
    for (const image of newImages) {
      void uploadImage(image)
    }
  }

  const removeImage = (imageId: string) => {
    const target = images.find((image) => image.id === imageId)
    if (target) {
      URL.revokeObjectURL(target.previewUrl)
    }

    setImages((previous) =>
      previous.filter((image) => image.id !== imageId),
    )
    setUploadError(null)
  }

  const handleSubmit = async () => {
    if (!canSubmit) {
      return
    }

    const imageUrls = images.flatMap((image) =>
      image.status === 'done' && image.url ? [image.url] : [],
    )
    const result = await dispatch(
      createPost({ content: trimmed, image_urls: imageUrls }),
    )

    // 只有发布成功才清空内容和图片；失败时保留让用户重试
    if (createPost.fulfilled.match(result)) {
      for (const image of images) {
        URL.revokeObjectURL(image.previewUrl)
      }
      setContent('')
      setImages([])
      setUploadError(null)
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

        {images.length > 0 ? (
          <div
            className="composer__images"
            role="group"
            aria-label="已选择的图片"
          >
            {images.map((image, index) => (
              <div className="composer-image" key={image.id}>
                <img
                  src={image.previewUrl}
                  alt={`待发布图片 ${index + 1}`}
                />

                {image.status === 'uploading' ? (
                  <span className="composer-image__status" role="status">
                    上传中…
                  </span>
                ) : null}

                {image.status === 'error' ? (
                  <span
                    className="composer-image__status composer-image__status--error"
                    role="alert"
                  >
                    {image.error ?? '上传失败'}
                  </span>
                ) : null}

                <button
                  className="composer-image__remove"
                  type="button"
                  aria-label={`移除第 ${index + 1} 张图片`}
                  onClick={() => removeImage(image.id)}
                  disabled={submitting}
                >
                  <CloseOutlined aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        ) : null}

        {imageError ? (
          <p className="composer__error" role="alert">
            {imageError}
          </p>
        ) : null}

        <div className="composer__footer">
          <div className="composer__tools">
            <input
              ref={fileInputRef}
              type="file"
              accept={IMAGE_ACCEPT}
              multiple
              hidden
              onChange={handleFileChange}
            />
            <button
              className="composer__tool"
              type="button"
              aria-label="添加图片"
              title={`添加图片（最多 ${MAX_IMAGES} 张，每张不超过 ${MAX_IMAGE_MB}MB）`}
              onClick={() => fileInputRef.current?.click()}
              disabled={submitting || images.length >= MAX_IMAGES}
            >
              <PictureOutlined aria-hidden="true" />
            </button>

            {images.length > 0 ? (
              <span className="composer__image-count">
                {images.length}/{MAX_IMAGES}
              </span>
            ) : null}
          </div>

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
            disabled={!canSubmit}
          >
            {submitting ? '发布中…' : '发帖'}
          </button>
        </div>
      </div>
    </section>
  )
}

export default PostComposer
