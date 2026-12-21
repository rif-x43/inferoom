import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from '@/components/ui/sonner'
import { queryClient } from '@/lib/queryClient'

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <main className="grid min-h-dvh place-items-center p-6">
        <p className="text-muted-foreground">Inferoom scaffold</p>
      </main>
      <Toaster position="top-center" />
    </QueryClientProvider>
  )
}
