import { Outlet } from 'react-router'
import { RouteAnnouncer } from '@/app/RouteAnnouncer'

/** Wraps every route. During the first load the root's HydrateFallback shows instead. */
export function RootLayout() {
  return (
    <>
      <Outlet />
      <RouteAnnouncer />
    </>
  )
}
