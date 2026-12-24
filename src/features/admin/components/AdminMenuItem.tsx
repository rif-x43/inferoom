import { ChartColumn } from 'lucide-react'
import { Link } from 'react-router'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useIsPlatformAdmin } from '@/features/admin/hooks/useAdmin'

/**
 * The account menu's Admin link, for platform admins only. The menu mounts its items when
 * opened, so the check runs then, not on every page load.
 */
export function AdminMenuItem() {
  const { data: isAdmin } = useIsPlatformAdmin()
  if (!isAdmin) return null
  return (
    <DropdownMenuItem asChild>
      <Link to="/admin">
        <ChartColumn />
        Admin
      </Link>
    </DropdownMenuItem>
  )
}
