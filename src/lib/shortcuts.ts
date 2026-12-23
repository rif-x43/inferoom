import { useEffect, useRef } from 'react'

/** Typing in a field: single-key shortcuts must not fire. */
export const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

const overlayOpen = () =>
  document.querySelector(
    ':is([role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"])[data-state="open"]',
  ) !== null

/** Keys as KeyboardEvent.key gives them; letters in lower case. */
const KEYS = ['t', 'd', 'w', '?', 'ArrowLeft', 'ArrowRight'] as const
export type ShortcutKey = (typeof KEYS)[number]
const isShortcutKey = (key: string): key is ShortcutKey => (KEYS as readonly string[]).includes(key)

/**
 * Single-key shortcuts for the page that's showing. Ignored while typing, while a dialog or
 * menu is open, and with Ctrl, Cmd or Alt held (those belong to the browser and the shell).
 */
export function useKeyShortcuts(handlers: Partial<Record<ShortcutKey, () => void>>) {
  const latest = useRef(handlers)
  useEffect(() => {
    latest.current = handlers
  })

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return
      if (isTyping(e.target) || overlayOpen()) return
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (!isShortcutKey(key)) return
      const handler = latest.current[key]
      if (!handler) return
      // Holding an arrow steps through dates; holding a letter shouldn't repeat it.
      if (e.repeat && key !== 'ArrowLeft' && key !== 'ArrowRight') return
      e.preventDefault()
      handler()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
    }
  }, [])
}
