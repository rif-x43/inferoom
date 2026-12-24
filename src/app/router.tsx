import { createBrowserRouter } from 'react-router'
import { keepHistoryShallow, seedHistory } from '@/app/appHistory'
import { RootLayout } from '@/app/RootLayout'
import { RouteError } from '@/app/RouteError'
import { SplashScreen } from '@/components/brand/SplashScreen'
import { RequireAuth } from '@/features/auth/components/RequireAuth'

const sections = () => import('@/features/classrooms/components/ClassroomSections')

seedHistory()

// Every screen is its own chunk; the guard and splash stay in the entry bundle.
export const router = createBrowserRouter([
  {
    Component: RootLayout,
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
        path: 'join/:code',
        lazy: async () => ({
          Component: (await import('@/features/invites/components/JoinPage')).JoinPage,
        }),
      },
      {
        lazy: async () => ({
          Component: (await import('@/features/legal/components/DocumentLayout')).DocumentLayout,
        }),
        children: [
          {
            path: 'about',
            lazy: async () => ({
              Component: (await import('@/features/legal/components/AboutPage')).AboutPage,
            }),
          },
          {
            path: 'privacy',
            lazy: async () => ({
              Component: (await import('@/features/legal/components/PrivacyPage')).PrivacyPage,
            }),
          },
          {
            path: 'terms',
            lazy: async () => ({
              Component: (await import('@/features/legal/components/TermsPage')).TermsPage,
            }),
          },
        ],
      },
      {
        Component: RequireAuth,
        children: [
          {
            path: 'welcome',
            lazy: async () => ({
              Component: (await import('@/features/onboarding/components/WelcomePage')).WelcomePage,
            }),
          },
          {
            lazy: async () => ({ Component: (await import('@/layouts/AppShell')).AppShell }),
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('@/features/classrooms/components/ClassroomsPage'))
                    .ClassroomsPage,
                }),
              },
              {
                path: 'me',
                lazy: async () => ({
                  Component: (await import('@/features/profile/components/ProfilePage'))
                    .ProfilePage,
                }),
              },
              {
                path: 'admin',
                lazy: async () => ({
                  Component: (await import('@/features/admin/components/AdminPage')).AdminPage,
                }),
              },
              {
                path: 'c/:classroomId',
                lazy: async () => ({
                  Component: (await import('@/features/classrooms/components/ClassroomLayout'))
                    .ClassroomLayout,
                }),
                children: [
                  {
                    index: true,
                    lazy: async () => ({
                      Component: (await import('@/features/dashboard/components/DashboardPage'))
                        .DashboardPage,
                    }),
                  },
                  {
                    path: 'calendar',
                    lazy: async () => ({
                      Component: (await import('@/features/calendar/components/CalendarPage'))
                        .CalendarPage,
                    }),
                  },
                  {
                    path: 'routine',
                    lazy: async () => ({
                      Component: (await import('@/features/routine/components/RoutinePage'))
                        .RoutinePage,
                    }),
                  },
                  {
                    path: 'announcements',
                    lazy: async () => ({
                      Component: (
                        await import('@/features/announcements/components/AnnouncementsPage')
                      ).AnnouncementsPage,
                    }),
                  },
                  {
                    path: 'chat',
                    lazy: async () => ({ Component: (await sections()).ChatSection }),
                  },
                  {
                    path: 'more',
                    lazy: async () => ({
                      Component: (await import('@/features/classrooms/components/MoreSection'))
                        .MoreSection,
                    }),
                  },
                  {
                    path: 'courses',
                    lazy: async () => ({
                      Component: (await import('@/features/routine/components/CoursesSectionsPage'))
                        .CoursesSectionsPage,
                    }),
                  },
                  {
                    path: 'members',
                    lazy: async () => ({
                      Component: (await import('@/features/members/components/MembersPage'))
                        .MembersPage,
                    }),
                  },
                  {
                    path: 'settings',
                    lazy: async () => ({
                      Component: (
                        await import('@/features/classrooms/components/ClassroomSettingsPage')
                      ).ClassroomSettingsPage,
                    }),
                  },
                ],
              },
            ],
          },
        ],
      },
      // Design-system review page; dropped from production builds.
      ...(import.meta.env.DEV
        ? [
            {
              path: 'dev/system',
              lazy: async () => ({
                Component: (await import('@/dev/DesignSystemPage')).DesignSystemPage,
              }),
            },
          ]
        : []),
      {
        path: '*',
        lazy: async () => ({ Component: (await import('@/app/NotFoundPage')).NotFoundPage }),
      },
    ],
  },
])

keepHistoryShallow(router)
