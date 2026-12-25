import { lazy, Suspense } from 'react'

const AppLayout = lazy(() => import('@/layouts/AppLayout'))

function AppShellRoute() {
  return (
    <Suspense fallback={<div className="route-loading" aria-busy="true" />}>
      <AppLayout />
    </Suspense>
  )
}

export default AppShellRoute
