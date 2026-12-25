interface BrandBubblesProps {
  className?: string
}

// 登录页泡沫团的缩小版，用于空状态和右栏卡片，保持同一个品牌语汇
function BrandBubbles({ className }: BrandBubblesProps) {
  const classes = ['brand-bubbles', className].filter(Boolean).join(' ')

  return (
    <svg
      className={classes}
      viewBox="0 0 180 140"
      aria-hidden="true"
      focusable="false"
    >
      <circle
        cx="84"
        cy="64"
        r="44"
        fill="#dceeb1"
        stroke="#ffffff"
        strokeWidth="4"
      />
      <circle
        cx="34"
        cy="84"
        r="25"
        fill="#f3c9b6"
        stroke="#ffffff"
        strokeWidth="4"
      />
      <circle
        cx="138"
        cy="36"
        r="25"
        fill="#c8e6cd"
        stroke="#ffffff"
        strokeWidth="4"
      />
      <circle
        cx="52"
        cy="120"
        r="15"
        fill="#f4ecd6"
        stroke="#ffffff"
        strokeWidth="4"
      />
      <circle
        cx="133"
        cy="105"
        r="20"
        fill="#1a4be0"
        stroke="#ffffff"
        strokeWidth="4"
      />
      <circle
        cx="160"
        cy="20"
        r="7"
        fill="none"
        stroke="#111111"
        strokeWidth="2"
      />
      <circle
        cx="16"
        cy="24"
        r="5"
        fill="none"
        stroke="#111111"
        strokeWidth="2"
      />
      <circle
        cx="164"
        cy="126"
        r="4"
        fill="none"
        stroke="#111111"
        strokeWidth="2"
      />
    </svg>
  )
}

export default BrandBubbles
