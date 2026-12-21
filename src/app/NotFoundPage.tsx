import { Compass } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/states/EmptyState'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <EmptyState
        icon={Compass}
        title="Page not found"
        message="This link doesn't go anywhere. It may be mistyped or out of date."
        action={
          <Button asChild className="rounded-full">
            <Link to="/">Go to my classrooms</Link>
          </Button>
        }
      />
    </div>
  )
}
