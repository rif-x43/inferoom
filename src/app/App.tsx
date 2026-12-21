import { QueryClientProvider } from '@tanstack/react-query'
import { PwaUpdatePrompt } from '@/app/PwaUpdatePrompt'
import { Logo } from '@/components/brand/Logo'
import { Toaster } from '@/components/ui/sonner'
import { queryClient } from '@/lib/queryClient'

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <main className="grid min-h-dvh place-items-center p-6">
        <Logo variant="lockup" className="h-10" />
      </main>
      <Toaster position="top-center" />
      <PwaUpdatePrompt />
    </QueryClientProvider>
  )
}
