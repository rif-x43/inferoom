import { createBrowserRouter } from 'react-router'
import { RouteError } from '@/app/RouteError'
import { SplashScreen } from '@/components/brand/SplashScreen'
import { RequireAuth } from '@/features/auth/components/RequireAuth'

// Every screen is its own chunk; the guard and splash stay in the entry bundle.
export const router = createBrowserRouter([
  {
    HydrateFallback: SplashScreen,
    ErrorBoundary: RouteError,
    children: [
      {
        path: 'login',
        lazy: async () => ({
          Component: (await import('@/features/auth/components/LoginPage')).LoginPage,
        }),
      },
      {
        path: 'auth/callback',
        lazy: async () => ({
          Component: (await import('@/features/auth/components/AuthCallbackPage')).AuthCallbackPage,
        }),
      },
      {
        Component: RequireAuth,
        children: [
          {
            index: true,
            lazy: async () => ({
              Component: (await import('@/app/HomePlaceholder')).HomePlaceholder,
            }),
          },
        ],
      },
      {
        path: '*',
        lazy: async () => ({ Component: (await import('@/app/NotFoundPage')).NotFoundPage }),
      },
    ],
  },
])
