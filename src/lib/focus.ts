/**
 * For a Radix dialog or sheet's onOpenAutoFocus: focus the panel itself instead of its
 * first control, which is often the close button. Keyboard users start inside the
 * dialog, and nothing looks selected for everyone else. A field with autoFocus still
 * takes focus, because Radix skips this event when focus is already inside the panel.
 */
export function focusPanelOnOpen(event: Event, handler?: (event: Event) => void) {
  handler?.(event)
  if (event.defaultPrevented) return
  event.preventDefault()
  if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus({ preventScroll: true })
}
