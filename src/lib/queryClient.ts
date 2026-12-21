import { QueryClient } from '@tanstack/react-query'

// Tuned for mobile data: don't refetch on every focus, keep data warm for a minute.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 10 * 60_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        // Postgres/PostgREST errors with a code are deterministic (RLS, not found); don't retry.
        if (typeof error === 'object' && 'code' in error) return false
        return failureCount < 2
      },
    },
  },
})
