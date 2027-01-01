import { useSyncExternalStore } from 'react'

// Small persisted bits of shell state. Storage can fail (private mode): fall back to memory.

const SIDEBAR_KEY = 'inferoom:sidebar-collapsed'
const LAST_CLASSROOM_KEY = 'inferoom:last-classroom'
const OPENED_KEY = 'inferoom:classroom-opened'
const SORT_KEY = 'inferoom:classroom-sort'
const FOLDED_KEY = 'inferoom:dashboard-folded'

function read(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // The value lasts for this visit only.
  }
}

let collapsed = read(SIDEBAR_KEY) === '1'
const listeners = new Set<() => void>()

export function setSidebarCollapsed(next: boolean) {
  collapsed = next
  write(SIDEBAR_KEY, next ? '1' : '0')
  for (const l of listeners) l()
}

export function toggleSidebar() {
  setSidebarCollapsed(!collapsed)
}

/** The user's choice for wide screens. Between 768 and 1100 px the sidebar is always a rail. */
export function useSidebarCollapsed() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    () => collapsed,
  )
}

/** The classroom the command palette offers pages for when you're on the classroom list. */
export function lastClassroomId() {
  return read(LAST_CLASSROOM_KEY)
}

export function rememberClassroom(id: string) {
  write(LAST_CLASSROOM_KEY, id)
  write(OPENED_KEY, JSON.stringify({ ...classroomsOpenedAt(), [id]: Date.now() }))
}

/** When each classroom was last opened on this device, for "Recently opened". */
export function classroomsOpenedAt(): Record<string, number> {
  try {
    const parsed: unknown = JSON.parse(read(OPENED_KEY) ?? '{}')
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, number>) : {}
  } catch {
    return {}
  }
}

export type ClassroomSort = 'joined' | 'opened' | 'name'

export const isClassroomSort = (v: string | null): v is ClassroomSort =>
  v === 'joined' || v === 'opened' || v === 'name'

export function savedClassroomSort(): ClassroomSort {
  const v = read(SORT_KEY)
  return isClassroomSort(v) ? v : 'joined'
}

export function saveClassroomSort(sort: ClassroomSort) {
  write(SORT_KEY, sort)
}

/** The dashboard's lists that can be folded: the rest of the day, and the next days. */
export type DashboardList = 'day' | 'upcoming'

const foldedLists = new Set((read(FOLDED_KEY) ?? '').split(','))

export const isListFolded = (list: DashboardList) => foldedLists.has(list)

export function saveListFolded(list: DashboardList, folded: boolean) {
  if (folded) foldedLists.add(list)
  else foldedLists.delete(list)
  write(FOLDED_KEY, [...foldedLists].filter(Boolean).join(','))
}

let shortcutsOpen = false
const shortcutsListeners = new Set<() => void>()

/** One shortcuts dialog for the whole shell: the account menu and "?" both open it. */
export function setShortcutsOpen(next: boolean) {
  shortcutsOpen = next
  for (const l of shortcutsListeners) l()
}

export function useShortcutsOpen() {
  return useSyncExternalStore(
    (listener) => {
      shortcutsListeners.add(listener)
      return () => {
        shortcutsListeners.delete(listener)
      }
    },
    () => shortcutsOpen,
  )
}
