import type { Enums } from '@/lib/database.types'

export type ClassroomRole = Enums<'classroom_role'>

export const roleLabel: Record<ClassroomRole, string> = {
  admin: 'Admin',
  moderator: 'Moderator',
  member: 'Member',
}

export const roleRank: Record<ClassroomRole, number> = { admin: 0, moderator: 1, member: 2 }
