import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'

import { AuthModeTransitionContext } from './modeTransition'
import '@/styles/auth.css'

interface AuthShellProps {
  /** 登录 / 注册表单，由路由子页面传入 */
  children: ReactNode
}

/** 认证页面的三种阶段 */
type GatePhase = 'gate' | 'opening' | 'form'

/** 登录 / 注册切换的三个阶段 */
type ModePhase = 'idle' | 'leaving' | 'entering'

/** 切换方向：去注册是向前，回登录是向后 */
type ModeDirection = 'forward' | 'backward'

/** 泡沫团的基础坐标系；气泡用百分比定位，随容器一起缩放 */
const FOAM_BASE_WIDTH = 520
const FOAM_BASE_HEIGHT = 470

/** 点击后等动画走完，再切换到可聚焦的完整表单 */
const OPENING_DURATION = 1100

/** 内容滑出、滑入的时长；CSS 里对应 150ms / 340ms，JS 稍留余量 */
const MODE_EXIT_DURATION = 160
const MODE_ENTER_DURATION = 360

/** 纸卡高度变化的时长；和入场滑动接近，但稍短一点，避免拖沓 */
const PANEL_HEIGHT_DURATION = 320

/** 纸卡背后两张色纸向外露出的最大宽度（和 CSS 的 bleed 对应） */
const PANEL_STACK_BLEED = 32

interface Bubble {
  /** 相对 520 × 470 泡沫团的左上角坐标 */
  x: number
  y: number
  /** 直径，以 520 宽为基准 */
  size: number
  /** 实心泡沫或空心泡沫 */
  variant: 'solid' | 'outline'
  /** CSS 颜色；实心气泡用作填充，空心气泡用作描边 */
  color: string
  /** 点击后向外扩散的方向和距离，百分比相对气泡自身尺寸 */
  dx: number
  dy: number
  /** 点击后的膨胀倍数 */
  scale: number
  /** 扩散延迟，让泡沫看起来不是一个整体在动 */
  delay: number
}

/**
 * 泡沫团的数据。
 *
 * 这些数字来自手工摆出的形态：中间一个最大的泡沫，周围有几个大小不同的
 * 实心泡沫和空心泡沫。点击后它们向四周膨胀并淡出，中间的空隙由表单接管。
 */
const BUBBLES: Bubble[] = [
  {
    x: 104,
    y: 64,
    size: 304,
    variant: 'solid',
    color: 'var(--auth-lime)',
    dx: 0,
    dy: 6.6,
    scale: 1.55,
    delay: 0,
  },
  {
    x: -6,
    y: 150,
    size: 182,
    variant: 'solid',
    color: 'var(--auth-coral)',
    dx: -60.4,
    dy: 8.8,
    scale: 1.25,
    delay: 20,
  },
  {
    x: 340,
    y: 24,
    size: 156,
    variant: 'solid',
    color: 'var(--auth-mint)',
    dx: 57.7,
    dy: -38.5,
    scale: 1.35,
    delay: 50,
  },
  {
    x: 280,
    y: 276,
    size: 214,
    variant: 'solid',
    color: 'var(--auth-blue)',
    dx: 32.7,
    dy: 46.7,
    scale: 1.28,
    delay: 80,
  },
  {
    x: 28,
    y: 328,
    size: 112,
    variant: 'solid',
    color: 'var(--auth-cream)',
    dx: -53.6,
    dy: 80.4,
    scale: 1.3,
    delay: 110,
  },
  {
    x: 474,
    y: 190,
    size: 52,
    variant: 'outline',
    color: 'var(--auth-ink)',
    dx: 0,
    dy: 0,
    scale: 1.5,
    delay: 90,
  },
  {
    x: 496,
    y: 340,
    size: 34,
    variant: 'outline',
    color: 'var(--auth-ink)',
    dx: 0,
    dy: 0,
    scale: 1.6,
    delay: 120,
  },
  {
    x: 186,
    y: -24,
    size: 72,
    variant: 'outline',
    color: 'var(--auth-ink)',
    dx: 0,
    dy: 0,
    scale: 1.45,
    delay: 140,
  },
]

type BubbleStyle = CSSProperties & {
  '--auth-bubble-x': string
  '--auth-bubble-y': string
  '--auth-bubble-fill': string
  '--auth-bubble-scale': string
  '--auth-bubble-delay': string
}

/**
 * 认证页面外壳。
 *
 * 第一次打开时，画面只有：
 * - 左上角的 FORUM 标识
 * - 居中的彩色泡沫团和一个黑色“进入”按钮
 * - 页面底部被裁切的大号 FORUM 字标
 *
 * 点击页面任意位置后，泡沫向外膨胀散开，彩色的表单纸卡从画面中心生长出来。
 * 面板完全打开之后，才把焦点交给面板，避免动画期间键盘焦点落在一个
 * 还没完整出现的区域里。
 *
 * 这个组件作为路由布局使用，登录和注册页面都挂在它下面：
 * 在登录和注册之间切换时，外壳不会重新挂载，所以泡沫动画不会重复播放。
 * 切换页面时只让表单内容滑出、新内容滑入，并让纸卡颜色和高度平滑变化。
 * 刷新页面会重新从“落地页”开始。
 */
function AuthShell({ children }: AuthShellProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const panelRef = useRef<HTMLElement>(null)
  const surfaceRef = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<GatePhase>('gate')
  const [reduceMotion, setReduceMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  )
  const [modePhase, setModePhase] = useState<ModePhase>('idle')
  const [modeDirection, setModeDirection] =
    useState<ModeDirection>('forward')
  const pendingPathRef = useRef<'/login' | '/register' | null>(null)
  const previousHeightRef = useRef<number | null>(null)

  const isRegister = location.pathname.startsWith('/register')

  // 跟随系统“减少动态效果”设置，点击时决定是播放动画还是直接显示表单
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleChange = () => setReduceMotion(media.matches)

    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [])

  // 登录 / 注册切换时更新标签页标题
  useEffect(() => {
    const previousTitle = document.title
    document.title = location.pathname.startsWith('/register')
      ? '注册 — FORUM'
      : '登录 — FORUM'

    return () => {
      document.title = previousTitle
    }
  }, [location.pathname])

  // 动画结束后，让面板成为真正可交互、可聚焦的界面
  useEffect(() => {
    if (phase !== 'opening') {
      return
    }

    const timer = window.setTimeout(() => setPhase('form'), OPENING_DURATION)
    return () => window.clearTimeout(timer)
  }, [phase])

  // 登录 / 注册切换时，先让旧内容滑出，再导航并让新内容滑入。
  // flushSync 保证“切换阶段”和导航在同一个提交里完成，
  // 这样旧内容不会在新页面上再闪一下退出动画。
  useEffect(() => {
    if (modePhase === 'leaving') {
      const timer = window.setTimeout(() => {
        const target = pendingPathRef.current

        if (!target) {
          setModePhase('idle')
          return
        }

        flushSync(() => {
          setModePhase('entering')
          navigate(target)
        })
      }, MODE_EXIT_DURATION)

      return () => window.clearTimeout(timer)
    }

    if (modePhase === 'entering') {
      const timer = window.setTimeout(() => {
        pendingPathRef.current = null
        setModePhase('idle')
      }, MODE_ENTER_DURATION)

      return () => window.clearTimeout(timer)
    }

    return undefined
  }, [modePhase, navigate])

  /*
   * 注册表单改成上下排列后，它比登录表单高。
   * 切换页面时，如果直接让纸卡自己变高 / 变矮，画面会跳一下。
   *
   * 这里在导航完成的瞬间读取新表单的自然高度，再用 Web Animations API
   * 把表面高度从旧高度平滑过渡到新高度。期间用 overflow: hidden 裁掉
   * 还没展开的部分；动画结束后恢复自动高度，不留下固定像素值。
   */
  useLayoutEffect(() => {
    // React Router 可能会把导航更新放到下一帧才提交；等地址栏已经指向
    // 目标页面、新表单真正挂载后再测量高度，否则会测到旧表单的高度。
    if (
      modePhase !== 'entering' ||
      reduceMotion ||
      !pendingPathRef.current ||
      location.pathname !== pendingPathRef.current
    ) {
      return
    }

    const surface = surfaceRef.current
    const fromHeight = previousHeightRef.current
    previousHeightRef.current = null

    if (!surface || fromHeight === null) {
      return
    }

    const toHeight = surface.getBoundingClientRect().height

    if (Math.abs(toHeight - fromHeight) < 1) {
      return
    }

    const animation = surface.animate(
      [{ height: `${fromHeight}px` }, { height: `${toHeight}px` }],
      {
        duration: PANEL_HEIGHT_DURATION,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    )

    surface.style.overflow = 'hidden'

    const finish = () => {
      surface.style.overflow = ''
    }

    animation.addEventListener('finish', finish)
    animation.addEventListener('cancel', finish)

    return () => {
      animation.removeEventListener('finish', finish)
      animation.removeEventListener('cancel', finish)

      if (animation.playState !== 'finished') {
        animation.cancel()
      }

      surface.style.overflow = ''
    }
  }, [modePhase, reduceMotion, location.pathname])

  // 面板完整出现后，把焦点交给面板本身。
  // 面板通过 aria-labelledby 关联标题，读屏器会读出“登录 / 注册”；
  // 不直接聚焦输入框，可以避免触屏键盘在动画刚结束时突然弹出，
  // 也避免第一个输入框一直带着一个很重的焦点框。
  // 用户按一次 Tab 就会进入第一个输入框。
  useEffect(() => {
    if (phase !== 'form') {
      return
    }

    const timer = window.setTimeout(() => {
      panelRef.current?.focus({ preventScroll: true })
    }, 0)

    return () => window.clearTimeout(timer)
  }, [phase, location.pathname])

  /**
   * 发起一次登录 / 注册切换。
   *
   * 如果系统开启了“减少动态效果”，就不做滑出等待，直接导航。
   * 正常模式下先进入 leaving 阶段，由 CSS 播放旧内容退出、纸卡换色；
   * 160ms 后再导航，并在导航的同一个提交里进入 entering 阶段，
   * 新内容挂载后自动播放滑入动画。
   */
  const requestModeChange = useCallback(
    (to: '/login' | '/register') => {
      if (
        phase !== 'form' ||
        modePhase !== 'idle' ||
        location.pathname === to
      ) {
        return
      }

      pendingPathRef.current = to
      setModeDirection(to === '/register' ? 'forward' : 'backward')

      if (reduceMotion) {
        navigate(to)
        return
      }

      // 记下当前纸卡高度，导航后用它作为高度过渡的起点
      previousHeightRef.current = surfaceRef.current
        ? surfaceRef.current.getBoundingClientRect().height
        : null

      setModePhase('leaving')
    },
    [phase, modePhase, location.pathname, navigate, reduceMotion],
  )

  const modeTransitionValue = useMemo(
    () => ({
      requestModeChange,
      isSwitching: modePhase !== 'idle',
    }),
    [requestModeChange, modePhase],
  )

  /**
   * 打开登录面板。
   *
   * 打开前先测量面板的真实宽高，算出刚好能盖住四角所需的圆半径。
   * 圆半径额外加上纸卡背后色纸露出的宽度，确保背后的奶油色和薄荷色
   * 色纸也会随着圆形切口一起出现，而不是最后突然弹出来。
   */
  const openPanel = useCallback(() => {
    if (phase !== 'gate') {
      return
    }

    const panel = panelRef.current
    if (panel) {
      const radius =
        Math.hypot(
          panel.offsetWidth + PANEL_STACK_BLEED,
          panel.offsetHeight + PANEL_STACK_BLEED,
        ) /
          2 +
        6
      panel.style.setProperty('--auth-reveal-radius', `${radius}px`)
    }

    setPhase(reduceMotion ? 'form' : 'opening')
  }, [phase, reduceMotion])

  const targetClass =
    modePhase === 'leaving'
      ? modeDirection === 'forward'
        ? 'auth-shell--to-register'
        : 'auth-shell--to-login'
      : ''
  const shellClass = [
    'auth-shell',
    `auth-shell--${phase}`,
    isRegister ? 'auth-shell--register' : 'auth-shell--login',
    `auth-shell--mode-${modePhase}`,
    targetClass,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <main className={shellClass}>
      <div className="auth-brand">
        <span className="auth-brand__mark" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        FORUM
      </div>

      {/* 底部的大号字标：只是排版元素，不进入无障碍树 */}
      <div className="auth-wordmark" aria-hidden="true">
        FORUM
      </div>

      {phase !== 'form' ? (
        <section
          className="auth-landing"
          onClick={phase === 'gate' ? openPanel : undefined}
        >
          <h1 className="sr-only" id="auth-gate-title">
            FORUM 公共讨论广场
          </h1>

          <div className="auth-foam" aria-hidden="true">
            {BUBBLES.map((bubble) => {
              const style: BubbleStyle = {
                left: `${(bubble.x / FOAM_BASE_WIDTH) * 100}%`,
                top: `${(bubble.y / FOAM_BASE_HEIGHT) * 100}%`,
                width: `${(bubble.size / FOAM_BASE_WIDTH) * 100}%`,
                '--auth-bubble-x': `${bubble.dx}%`,
                '--auth-bubble-y': `${bubble.dy}%`,
                '--auth-bubble-fill': bubble.color,
                '--auth-bubble-scale': String(bubble.scale),
                '--auth-bubble-delay': `${bubble.delay}ms`,
              }

              return (
                <span
                  aria-hidden="true"
                  className={`auth-bubble auth-bubble--${bubble.variant}`}
                  key={`${bubble.x}-${bubble.y}-${bubble.variant}`}
                  style={style}
                />
              )
            })}
          </div>

          <button
            className="auth-enter"
            type="button"
            aria-label="进入登录"
            onClick={(event) => {
              // 阻止事件继续冒泡到 .auth-landing，避免一次点击触发两次打开逻辑
              event.stopPropagation()
              openPanel()
            }}
          >
            <span>进入</span>
            <svg
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M3 8h9M8.6 3.8 12.8 8l-4.2 4.2"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </section>
      ) : null}

      {/*
        登录 / 注册页面先挂载但保持 inert：
        这样它们不会抢走键盘焦点，屏幕阅读器也不会在落地页阶段读到表单。
        视觉上由 .auth-panel 的 clip-path 控制从中心展开。
      */}
      <div
        className="auth-panel-layer"
        inert={phase !== 'form'}
        aria-hidden={phase !== 'form'}
      >
        <section
          className="auth-panel"
          ref={panelRef}
          tabIndex={-1}
          aria-labelledby="auth-title"
        >
          <div className="auth-panel__surface" ref={surfaceRef}>
            <AuthModeTransitionContext.Provider value={modeTransitionValue}>
              <div className="auth-panel__content">
                <div
                  className="auth-mode-content"
                  key={location.pathname}
                  data-direction={modeDirection}
                >
                  {children}
                </div>
              </div>
            </AuthModeTransitionContext.Provider>
          </div>
        </section>
      </div>
    </main>
  )
}

export default AuthShell
