import type { PersistedClient } from '@tanstack/react-query-persist-client'

/**
 * How the query cache is written to localStorage. Compressed, because a few classrooms' calendars
 * would outgrow its 5 MB as plain JSON, and then nothing would be saved at all.
 */
export async function packCache(client: PersistedClient): Promise<string> {
  const json = JSON.stringify({
    ...client,
    clientState: {
      ...client.clientState,
      // A refresh that failed offline says nothing about the data: save it as the good copy it is.
      queries: client.clientState.queries.map((query) => ({
        ...query,
        state: { ...query.state, status: 'success', error: null, fetchFailureReason: null },
      })),
    },
  })
  if (typeof CompressionStream === 'undefined') return json
  const packed = new Blob([json]).stream().pipeThrough(new CompressionStream('deflate'))
  const bytes = new Uint8Array(await new Response(packed).arrayBuffer())
  let binary = ''
  // In steps: a call can't take a whole cache's worth of arguments.
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  }
  return btoa(binary)
}

export async function unpackCache(saved: string): Promise<PersistedClient> {
  // Plain JSON: a browser without CompressionStream.
  if (saved.startsWith('{')) return JSON.parse(saved) as PersistedClient
  const bytes = Uint8Array.from(atob(saved), (c) => c.charCodeAt(0))
  const json = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))
  return (await new Response(json).json()) as PersistedClient
}
