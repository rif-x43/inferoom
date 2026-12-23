// Dev-only sample data shared by the design system page.

export const SLOTS = ['green', 'teal', 'cyan', 'blue', 'indigo', 'violet', 'plum', 'pink'] as const
export type Slot = (typeof SLOTS)[number]

// Full class names so Tailwind generates them.
export const RULE: Record<Slot, string> = {
  green: 'bg-course-green',
  teal: 'bg-course-teal',
  cyan: 'bg-course-cyan',
  blue: 'bg-course-blue',
  indigo: 'bg-course-indigo',
  violet: 'bg-course-violet',
  plum: 'bg-course-plum',
  pink: 'bg-course-pink',
}

export const COURSE: Record<Slot, string> = {
  green: 'CSE2201',
  teal: 'CSE2202',
  cyan: 'CSE2203',
  blue: 'CSE2204',
  indigo: 'CSE2205',
  violet: 'CSE2206',
  plum: 'HUM2207',
  pink: 'MATH2209',
}
