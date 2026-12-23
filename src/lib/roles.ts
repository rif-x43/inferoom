import { Constants, type Enums } from '@/lib/database.types'

export type ClassroomRole = Enums<'classroom_role'>

export const roleLabel: Record<ClassroomRole, string> = {
  creator: 'Creator',
  admin: 'Admin',
  moderator: 'Moderator',
  member: 'Member',
}

export const roleRank: Record<ClassroomRole, number> = {
  creator: 0,
  admin: 1,
  moderator: 2,
  member: 3,
}

/** All roles, in rank order, straight from the generated enum. */
export const classroomRoles = Constants.public.Enums.classroom_role

/** Moderators and up manage the routine, calendar and posts. */
export function canModerate(role: ClassroomRole) {
  return role !== 'member'
}

/** The creator and admins manage settings, invites and members. */
export function isAdmin(role: ClassroomRole) {
  return role === 'creator' || role === 'admin'
}

/**
 * The roles `actor` can give `target`, mirroring the database's policy: admins manage
 * moderators and members; only the creator makes or unmakes admins; nobody touches the
 * creator, and nobody can be made creator (it only passes on when the creator leaves).
 */
export function assignableRoles(actor: ClassroomRole, target: ClassroomRole): ClassroomRole[] {
  if (!canManageMember(actor, target)) return []
  return classroomRoles.filter(
    (r) => r !== 'creator' && r !== target && (r !== 'admin' || actor === 'creator'),
  )
}

/** Whether `actor` may change or remove a member whose role is `target`. */
export function canManageMember(actor: ClassroomRole, target: ClassroomRole) {
  return isAdmin(actor) && roleRank[actor] < roleRank[target]
}
