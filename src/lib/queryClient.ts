import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import { onlineManager, QueryClient, type Query } from '@tanstack/react-query'
import { removeOldestQuery } from '@tanstack/react-query-persist-client'
import { isNetworkError } from '@/lib/network'
import { packCache, unpackCache } from '@/lib/savedCache'

/** How long saved data may be shown offline: long enough to cover a weekend. */
const PERSIST_MAX_AGE = 7 * 24 * 60 * 60_000

/**
 * Raise this when a saved query's data changes shape, so the new app doesn't read the old shape.
 * Not the build: a new version can take over while the phone is offline, and would open empty.
 */
const SAVED_SHAPE = '1'

// TanStack only hears about changes and starts out assuming there's a connection. Opened offline,
// it would miss the connection coming back.
onlineManager.setOnline(navigator.onLine)

// Tuned for mobile data: don't refetch on every focus, keep data warm for a minute.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      // At least as long as the saved cache, or saved queries would be dropped early.
      gcTime: PERSIST_MAX_AGE,
      refetchOnWindowFocus: false,
      // Offline, a page that isn't saved says so at once instead of loading forever.
      networkMode: 'always',
      refetchOnReconnect: true,
      // Only a request that never got an answer is worth repeating; RLS, validation and
      // not-found errors would fail the same way again.
      retry: (failureCount, error) =>
        onlineManager.isOnline() && isNetworkError(error) && failureCount < 3,
    },
    mutations: {
      // Fail at once with "You're offline" instead of a spinner that waits for the network.
      networkMode: 'always',
      retry: false,
    },
  },
})

/**
 * Loaded data is saved on the device so the app opens with it while offline.
 * They go through JSON, so query functions must return plain data: no Map, Set or Date.
 */
export const queryPersister = createAsyncStoragePersister({
  storage: window.localStorage,
  key: 'inferoom:query-cache',
  throttleTime: 2_000,
  serialize: packCache,
  deserialize: unpackCache,
  // Storage full: give up the oldest data, not all of it.
  retry: removeOldestQuery,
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
    // Not only successful ones: a failed refresh, as every one is offline, keeps the last data.
    shouldDehydrateQuery: (query: Query) =>
      query.state.data !== undefined && query.meta?.persist !== false,
  },
  maxAge: PERSIST_MAX_AGE,
  buster: SAVED_SHAPE,
}
