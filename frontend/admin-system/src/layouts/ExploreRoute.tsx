import { lazy, Suspense } from 'react'

const ExplorePage = lazy(() => import('@/pages/ExplorePage'))

function ExploreRoute() {
  return (
    <Suspense fallback={<div className="route-loading" aria-busy="true" />}>
      <ExplorePage />
    </Suspense>
  )
}

export default ExploreRoute
