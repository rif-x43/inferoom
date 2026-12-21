import { Constants, type Enums } from '@/lib/database.types'

export type ClassroomRole = Enums<'classroom_role'>

export const roleLabel: Record<ClassroomRole, string> = {
  admin: 'Admin',
  moderator: 'Moderator',
  member: 'Member',
}

export const roleRank: Record<ClassroomRole, number> = { admin: 0, moderator: 1, member: 2 }

/** All roles, in rank order, straight from the generated enum. */
export const classroomRoles = Constants.public.Enums.classroom_role

/** Moderators and admins manage the routine, calendar and posts. */
export function canModerate(role: ClassroomRole) {
  return role === 'admin' || role === 'moderator'
}
