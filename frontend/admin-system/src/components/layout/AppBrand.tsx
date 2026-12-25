import { Link } from 'react-router-dom'

interface AppBrandProps {
  className?: string
}

function AppBrand({ className }: AppBrandProps) {
  const classes = ['app-brand', className].filter(Boolean).join(' ')

  return (
    <Link to="/" className={classes} aria-label="FORUM 首页">
      <span className="app-brand__mark" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="app-brand__type">FORUM</span>
    </Link>
  )
}

export default AppBrand
