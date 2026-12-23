import { useSyncExternalStore } from 'react'

// Small persisted bits of shell state. Storage can fail (private mode): fall back to memory.

const SIDEBAR_KEY = 'inferoom:sidebar-collapsed'
const LAST_CLASSROOM_KEY = 'inferoom:last-classroom'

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
