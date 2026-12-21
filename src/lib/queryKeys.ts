// Every TanStack Query key lives here so invalidation stays consistent.
export const queryKeys = {
  profile: (userId: string) => ['profile', userId] as const,
  classrooms: {
    all: ['classrooms'] as const,
    mine: () => ['classrooms', 'mine'] as const,
    members: (classroomId: string) => ['classrooms', classroomId, 'members'] as const,
    invite: (classroomId: string) => ['classrooms', classroomId, 'invite'] as const,
  },
  invitePreview: (code: string) => ['invite-preview', code] as const,
} as const
