import { CloseOutlined } from '@ant-design/icons'
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from 'react'

import { uploadImageApi } from '@/api/media'
import { useAppDispatch } from '@/app/hooks'
import { updateProfile } from '@/features/auth/authSlice'
import type { UserProfileUpdatePayload } from '@/types'
import { getApiErrorMessage } from '@/utils/apiError'
import type { ProfileImageKind } from '@/utils/profileImage'

// 和后端上传接口的限制保持一致
const MAX_IMAGE_PIXELS = 40_000_000

const MIN_ZOOM = 1
const MAX_ZOOM = 4

interface KindConfig {
  title: string
  outputWidth: number
  outputHeight: number
  hint: string
}

const KIND_CONFIG: Record<ProfileImageKind, KindConfig> = {
  avatar: {
    title: '更换头像',
    outputWidth: 512,
    outputHeight: 512,
    hint: '头像会显示为圆形。拖动图片调整位置，再用滑块或加减号缩放。',
  },
  cover: {
    title: '更换背景图',
    outputWidth: 1600,
    outputHeight: 400,
    hint: '背景图按 4:1 裁剪。拖动图片调整位置，再用滑块或加减号缩放。',
  },
}

interface LoadedImage {
  element: HTMLImageElement
  width: number
  height: number
}

interface CropView {
  zoom: number
  x: number
  y: number
}

interface ViewportSize {
  width: number
  height: number
}

interface ProfileImageEditorProps {
  kind: ProfileImageKind
  previewUrl: string
  onClose: () => void
}

// 按照编辑器里看到的裁剪框，把原图绘制到目标尺寸的画布上
function cropImageToBlob(
  image: LoadedImage,
  viewport: ViewportSize,
  view: CropView,
  outputWidth: number,
  outputHeight: number,
): Promise<Blob> {
  const baseScale = Math.max(
    viewport.width / image.width,
    viewport.height / image.height,
  )
  const scale = baseScale * view.zoom
  const sourceWidth = viewport.width / scale
  const sourceHeight = viewport.height / scale
  const sourceX = Math.min(
    Math.max(0, image.width / 2 - (viewport.width / 2 + view.x) / scale),
    image.width - sourceWidth,
  )
  const sourceY = Math.min(
    Math.max(0, image.height / 2 - (viewport.height / 2 + view.y) / scale),
    image.height - sourceHeight,
  )

  const canvas = document.createElement('canvas')
  canvas.width = outputWidth
  canvas.height = outputHeight

  const context = canvas.getContext('2d')
  if (!context) {
    return Promise.reject(new Error('canvas is not supported'))
  }

  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.drawImage(
    image.element,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    outputWidth,
    outputHeight,
  )

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob)
        } else {
          reject(new Error('canvas toBlob failed'))
        }
      },
      'image/webp',
      0.92,
    )
  })
}

/**
 * 头像 / 个人主页背景图裁剪编辑器。
 *
 * 选中的图片只在本地按裁剪框画到 canvas 上，再上传裁剪结果，
 * 所以后端保存的是已经裁好、尺寸合适的图片。
 */
function ProfileImageEditor({
  kind,
  previewUrl,
  onClose,
}: ProfileImageEditorProps) {
  const dispatch = useAppDispatch()
  const config = KIND_CONFIG[kind]
  const titleId = useId()
  const hintId = useId()
  const rangeId = useId()

  const [image, setImage] = useState<LoadedImage | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [viewport, setViewport] = useState<ViewportSize>({
    width: 0,
    height: 0,
  })
  const [view, setView] = useState<CropView>({
    zoom: 1,
    x: 0,
    y: 0,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const dialogRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    originX: number
    originY: number
  } | null>(null)

  // 先把图片加载到内存，确认能读取后再显示裁剪区域
  useEffect(() => {
    let cancelled = false
    const element = new window.Image()
    element.decoding = 'async'

    const handleLoad = () => {
      if (cancelled) {
        return
      }
      if (element.naturalWidth * element.naturalHeight > MAX_IMAGE_PIXELS) {
        setLoadError('图片尺寸过大，请换一张小一点的图片。')
        return
      }
      setImage({
        element,
        width: element.naturalWidth,
        height: element.naturalHeight,
      })
    }
    const handleError = () => {
      if (!cancelled) {
        setLoadError('图片文件无效，请换一张图片。')
      }
    }

    element.addEventListener('load', handleLoad)
    element.addEventListener('error', handleError)
    element.src = previewUrl

    return () => {
      cancelled = true
      element.removeEventListener('load', handleLoad)
      element.removeEventListener('error', handleError)
    }
  }, [previewUrl])

  // 裁剪框会随弹窗宽度变化，用 ResizeObserver 拿到实际尺寸
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) {
      return
    }

    const measure = () => {
      const rect = stage.getBoundingClientRect()
      setViewport({ width: rect.width, height: rect.height })
    }

    // 初始测量放到下一帧，避免在 effect 内同步触发一次额外渲染
    const frame = window.requestAnimationFrame(measure)
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    return () => {
      window.cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [image])

  // 缩放后把图片偏移限制在裁剪框范围内，避免露白边
  const clampView = useCallback(
    (nextZoom: number, nextX: number, nextY: number): CropView => {
      if (
        !image ||
        viewport.width <= 0 ||
        viewport.height <= 0
      ) {
        return { zoom: nextZoom, x: 0, y: 0 }
      }

      const nextBaseScale = Math.max(
        viewport.width / image.width,
        viewport.height / image.height,
      )
      const nextScale = nextBaseScale * nextZoom
      const maxX = Math.max(
        0,
        (image.width * nextScale - viewport.width) / 2,
      )
      const maxY = Math.max(
        0,
        (image.height * nextScale - viewport.height) / 2,
      )

      return {
        zoom: nextZoom,
        x: Math.min(maxX, Math.max(-maxX, nextX)),
        y: Math.min(maxY, Math.max(-maxY, nextY)),
      }
    },
    [image, viewport],
  )

  const zoomTo = useCallback(
    (target: number | ((currentZoom: number) => number)) => {
      setView((previous) => {
        const raw =
          typeof target === 'function'
            ? target(previous.zoom)
            : target
        const nextZoom = Math.min(
          MAX_ZOOM,
          Math.max(MIN_ZOOM, raw),
        )
        return clampView(nextZoom, previous.x, previous.y)
      })
    },
    [clampView],
  )

  // 裁剪框尺寸变化后，渲染时重新约束偏移，不需要同步改 state
  const effectiveView = clampView(view.zoom, view.x, view.y)

  // 弹窗打开时锁定页面滚动，并把焦点放到关闭按钮
  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    return () => {
      document.body.style.overflow = previousOverflow
      previousFocus?.focus()
    }
  }, [])

  // Esc 关闭；Tab 在弹窗内部循环
  useEffect(() => {
    const handleDocumentKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (!saving) {
          event.preventDefault()
          onClose()
        }
        return
      }

      if (event.key !== 'Tab') {
        return
      }

      const dialog = dialogRef.current
      if (!dialog) {
        return
      }

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null)

      if (focusable.length === 0) {
        event.preventDefault()
        dialog.focus()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleDocumentKeyDown)
    return () =>
      document.removeEventListener('keydown', handleDocumentKeyDown)
  }, [onClose, saving])

  // 滚轮缩放；用原生监听才能阻止裁剪区域的页面滚动
  useEffect(() => {
    const stage = stageRef.current
    if (!stage || !image) {
      return
    }

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault()
      const factor = event.deltaY < 0 ? 1.08 : 1 / 1.08
      zoomTo((current) => current * factor)
    }

    stage.addEventListener('wheel', handleWheel, { passive: false })
    return () => stage.removeEventListener('wheel', handleWheel)
  }, [image, zoomTo])

  const handlePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (saving) {
      return
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: effectiveView.x,
      originY: effectiveView.y,
    }
  }

  const handlePointerMove = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) {
      return
    }
    const nextX = drag.originX + event.clientX - drag.startX
    const nextY = drag.originY + event.clientY - drag.startY
    setView((previous) =>
      clampView(previous.zoom, nextX, nextY),
    )
  }

  const handlePointerEnd = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) {
      return
    }
    dragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const handleStageKeyDown = (
    event: ReactKeyboardEvent<HTMLDivElement>,
  ) => {
    if (saving) {
      return
    }

    const step = event.shiftKey ? 24 : 8
    let handled = true

    switch (event.key) {
      case 'ArrowLeft':
        setView((previous) =>
          clampView(
            previous.zoom,
            previous.x - step,
            previous.y,
          ),
        )
        break
      case 'ArrowRight':
        setView((previous) =>
          clampView(
            previous.zoom,
            previous.x + step,
            previous.y,
          ),
        )
        break
      case 'ArrowUp':
        setView((previous) =>
          clampView(
            previous.zoom,
            previous.x,
            previous.y - step,
          ),
        )
        break
      case 'ArrowDown':
        setView((previous) =>
          clampView(
            previous.zoom,
            previous.x,
            previous.y + step,
          ),
        )
        break
      case '+':
      case '=':
        zoomTo((current) => current * 1.1)
        break
      case '-':
      case '_':
        zoomTo((current) => current / 1.1)
        break
      case '0':
        setView(clampView(1, 0, 0))
        break
      default:
        handled = false
    }

    if (handled) {
      event.preventDefault()
    }
  }

  const handleBackdropMouseDown = (
    event: ReactMouseEvent<HTMLDivElement>,
  ) => {
    if (event.target === event.currentTarget && !saving) {
      onClose()
    }
  }

  const handleSave = async () => {
    if (!image || saving || viewport.width <= 0) {
      return
    }

    setSaving(true)
    setError(null)

    let blob: Blob
    try {
      blob = await cropImageToBlob(
        image,
        viewport,
        effectiveView,
        config.outputWidth,
        config.outputHeight,
      )
    } catch {
      setError('图片处理失败，请换一张图片重试。')
      setSaving(false)
      return
    }

    const croppedFile = new File(
      [blob],
      `profile-${kind}.webp`,
      { type: blob.type || 'image/webp' },
    )

    let uploadedUrl: string
    try {
      const uploaded = await uploadImageApi(croppedFile)
      uploadedUrl = uploaded.url
    } catch (uploadError) {
      setError(getApiErrorMessage(uploadError))
      setSaving(false)
      return
    }

    const payload: UserProfileUpdatePayload =
      kind === 'avatar'
        ? { avatar_url: uploadedUrl }
        : { cover_url: uploadedUrl }
    const result = await dispatch(updateProfile(payload))

    if (updateProfile.fulfilled.match(result)) {
      onClose()
      return
    }

    setError(result.payload ?? '保存失败，请稍后重试。')
    setSaving(false)
  }

  const baseScale =
    image && viewport.width > 0 && viewport.height > 0
      ? Math.max(
          viewport.width / image.width,
          viewport.height / image.height,
        )
      : 1
  const scale = baseScale * effectiveView.zoom
  const renderedWidth = image ? image.width * scale : 0
  const renderedHeight = image ? image.height * scale : 0
  const stageReady = viewport.width > 0

  return (
    <div
      className="profile-editor__backdrop"
      onMouseDown={handleBackdropMouseDown}
    >
      <div
        ref={dialogRef}
        className="profile-editor"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <header className="profile-editor__header">
          <h2 id={titleId} className="profile-editor__title">
            {config.title}
          </h2>
          <button
            ref={closeButtonRef}
            className="profile-editor__close"
            type="button"
            aria-label="关闭"
            title="关闭"
            onClick={onClose}
            disabled={saving}
          >
            <CloseOutlined aria-hidden="true" />
          </button>
        </header>

        <div className="profile-editor__body">
          {loadError ? (
            <p className="profile-editor__load-error" role="alert">
              {loadError}
            </p>
          ) : image ? (
            <>
              <div
                ref={stageRef}
                className={`profile-editor__stage profile-editor__stage--${kind}`}
                role="group"
                tabIndex={0}
                aria-label={`${config.title}裁剪区域，可拖动，也可用方向键移动、加减号缩放`}
                aria-describedby={hintId}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
                onKeyDown={handleStageKeyDown}
              >
                <img
                  className="profile-editor__image"
                  src={previewUrl}
                  alt="待裁剪的图片"
                  draggable={false}
                  style={{
                    width: `${renderedWidth}px`,
                    height: `${renderedHeight}px`,
                    transform: `translate(calc(-50% + ${effectiveView.x}px), calc(-50% + ${effectiveView.y}px))`,
                    visibility: stageReady ? 'visible' : 'hidden',
                  }}
                />
              </div>

              <div className="profile-editor__controls">
                <button
                  className="profile-editor__zoom-button"
                  type="button"
                  aria-label="缩小"
                  title="缩小"
                  onClick={() => zoomTo((current) => current / 1.1)}
                  disabled={saving || effectiveView.zoom <= MIN_ZOOM}
                >
                  −
                </button>

                <label className="sr-only" htmlFor={rangeId}>
                  缩放比例
                </label>
                <input
                  id={rangeId}
                  className="profile-editor__zoom-range"
                  type="range"
                  min={MIN_ZOOM}
                  max={MAX_ZOOM}
                  step={0.01}
                  value={effectiveView.zoom}
                  onChange={(event) =>
                    zoomTo(Number(event.target.value))
                  }
                  disabled={saving}
                />

                <button
                  className="profile-editor__zoom-button"
                  type="button"
                  aria-label="放大"
                  title="放大"
                  onClick={() => zoomTo((current) => current * 1.1)}
                  disabled={saving || effectiveView.zoom >= MAX_ZOOM}
                >
                  +
                </button>

                <span className="profile-editor__zoom-value">
                  {Math.round(effectiveView.zoom * 100)}%
                </span>

                <button
                  className="link-button profile-editor__reset"
                  type="button"
                  onClick={() => setView(clampView(1, 0, 0))}
                  disabled={saving}
                >
                  重置
                </button>
              </div>

              <p
                id={hintId}
                className="profile-editor__hint"
              >
                {config.hint}
              </p>
            </>
          ) : (
            <p
              className="profile-editor__loading"
              role="status"
            >
              正在读取图片…
            </p>
          )}

          {error ? (
            <p className="profile-editor__error" role="alert">
              {error}
            </p>
          ) : null}
        </div>

        <footer className="profile-editor__footer">
          <button
            className="app-button app-button--ghost app-button--small"
            type="button"
            onClick={onClose}
            disabled={saving}
          >
            取消
          </button>
          <button
            className="app-button app-button--primary app-button--small"
            type="button"
            onClick={() => void handleSave()}
            disabled={!image || !stageReady || saving}
          >
            {saving ? '保存中…' : '保存'}
          </button>
        </footer>
      </div>
    </div>
  )
}

export default ProfileImageEditor
