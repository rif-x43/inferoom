import { useState } from 'react'

/**
 * Asks for your section once per classroom on this device, wherever you land first
 * (Dashboard or Routine). The "Pick your section" links can always reopen it.
 */
export function useSectionPrompt(classroomId: string, hasSections: boolean, picked: boolean) {
  const promptKey = `inferoom:section-prompted:${classroomId}`
  const [open, setOpen] = useState(() => {
    if (!hasSections || picked) return false
    try {
      return localStorage.getItem(promptKey) === null
    } catch {
      return false
    }
  })
  const onOpenChange = (next: boolean) => {
    setOpen(next)
    if (next) return
    try {
      localStorage.setItem(promptKey, '1')
    } catch {
      // Asked again next visit.
    }
  }
  return { open, onOpenChange }
}
