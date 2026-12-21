import { Link } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { UserMenu } from '@/layouts/UserMenu'

export function MobileTopBar({ title }: { title: string | undefined }) {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-md lg:hidden">
      <div className="flex h-14 items-center gap-3 pr-[max(0.75rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))]">
        <Link to="/" aria-label="Inferoom home" className="-m-2 p-2">
          <Logo variant="mark" decorative className="size-6" />
        </Link>
        <p className="min-w-0 flex-1 truncate font-semibold">{title ?? 'Inferoom'}</p>
        <UserMenu />
      </div>
    </header>
  )
}
