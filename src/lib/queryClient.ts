import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import { defaultShouldDehydrateQuery, QueryClient } from '@tanstack/react-query'
import { BUILD_ID } from '@/lib/contact'
import { isNetworkError } from '@/lib/network'

/** How long saved data may be shown offline: long enough to cover a weekend. */
const PERSIST_MAX_AGE = 7 * 24 * 60 * 60_000

// Tuned for mobile data: don't refetch on every focus, keep data warm for a minute.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      // At least as long as the saved cache, or saved queries would be dropped early.
      gcTime: PERSIST_MAX_AGE,
      refetchOnWindowFocus: false,
      // Only a request that never got an answer is worth repeating; RLS, validation and
      // not-found errors would fail the same way again.
      retry: (failureCount, error) => isNetworkError(error) && failureCount < 3,
    },
    mutations: {
      // Fail at once with "You're offline" instead of a spinner that waits for the network.
      networkMode: 'always',
      retry: false,
    },
  },
})

/**
 * Successful queries are saved on the device so the app opens with data while offline.
 * They go through JSON, so query functions must return plain data: no Map, Set or Date.
 */
export const queryPersister = createAsyncStoragePersister({
  storage: window.localStorage,
  key: 'inferoom:query-cache',
  throttleTime: 2_000,
})

declare module '@tanstack/react-query' {
  interface Register {
    /** `persist: false` keeps a query out of the saved cache (e.g. expiring signed URLs). */
    queryMeta: { persist?: boolean }
  }
}

export const persistOptions = {
  persister: queryPersister,
  dehydrateOptions: {
    shouldDehydrateQuery: (query: Parameters<typeof defaultShouldDehydrateQuery>[0]) =>
      defaultShouldDehydrateQuery(query) && query.meta?.persist !== false,
  },
  maxAge: PERSIST_MAX_AGE,
  // A new build may change query shapes; start fresh rather than read an old shape.
  buster: BUILD_ID,
}
