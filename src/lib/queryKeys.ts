// Every TanStack Query key lives here so invalidation stays consistent.
export const queryKeys = {
  profile: (userId: string) => ['profile', userId] as const,
  studentId: (userId: string) => ['profile', userId, 'student-id'] as const,
  /** Classrooms that stop me deleting my account (I'm their only admin). */
  deletionBlockers: (userId: string) => ['profile', userId, 'deletion-blockers'] as const,
  avatars: {
    all: ['avatars'] as const,
    urls: (paths: readonly string[]) => ['avatars', ...paths] as const,
  },
  classrooms: {
    all: ['classrooms'] as const,
    mine: () => ['classrooms', 'mine'] as const,
    /** Signed URLs for classroom photos. Not under 'mine', so refetching the list keeps them. */
    avatarUrls: (paths: readonly string[]) => ['classroom-avatars', ...paths] as const,
    members: (classroomId: string) => ['classrooms', classroomId, 'members'] as const,
    invite: (classroomId: string) => ['classrooms', classroomId, 'invite'] as const,
    /** Time zone, week start, courses, sections and routine slots. */
    schedule: (classroomId: string) => ['classrooms', classroomId, 'schedule'] as const,
    mySection: (classroomId: string) => ['classrooms', classroomId, 'my-section'] as const,
    /** My section in every classroom, for the classroom list. */
    mySections: () => ['classrooms', 'my-sections'] as const,
  },
  calendar: {
    all: ['calendar'] as const,
    /** calendar_range for some classrooms, local dates and a section filter. */
    range: (classroomIds: readonly string[], from: string, to: string, filter: string) =>
      ['calendar', [...classroomIds].sort().join(','), from, to, filter] as const,
  },
  announcements: {
    all: ['announcements'] as const,
    classroom: (classroomId: string) => ['announcements', classroomId] as const,
    latest: (classroomId: string) => ['announcements', classroomId, 'latest'] as const,
    /** Pinned posts, all of them; filter is a category or 'all'. */
    pinned: (classroomId: string, filter: string) =>
      ['announcements', classroomId, 'pinned', filter] as const,
    /** The rest, newest first, a page at a time. */
    list: (classroomId: string, filter: string) =>
      ['announcements', classroomId, 'list', filter] as const,
  },
  invitePreview: (code: string) => ['invite-preview', code] as const,
} as const
