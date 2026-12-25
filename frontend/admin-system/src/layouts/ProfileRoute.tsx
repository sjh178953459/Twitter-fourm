import { lazy, Suspense } from 'react'

const ProfilePage = lazy(() => import('@/pages/ProfilePage'))

function ProfileRoute() {
  return (
    <Suspense fallback={<div className="route-loading" aria-busy="true" />}>
      <ProfilePage />
    </Suspense>
  )
}

export default ProfileRoute
