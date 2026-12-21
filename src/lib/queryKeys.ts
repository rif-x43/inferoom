// Every TanStack Query key lives here so invalidation stays consistent.
export const queryKeys = {
  profile: (userId: string) => ['profile', userId] as const,
  classrooms: {
    all: ['classrooms'] as const,
    mine: () => ['classrooms', 'mine'] as const,
    members: (classroomId: string) => ['classrooms', classroomId, 'members'] as const,
    invite: (classroomId: string) => ['classrooms', classroomId, 'invite'] as const,
    /** Time zone, week start, courses, sections and routine slots. */
    schedule: (classroomId: string) => ['classrooms', classroomId, 'schedule'] as const,
    mySection: (classroomId: string) => ['classrooms', classroomId, 'my-section'] as const,
  },
  invitePreview: (code: string) => ['invite-preview', code] as const,
} as const
