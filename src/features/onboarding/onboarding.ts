// Onboarding runs once per account on a device: new accounts have no classrooms, so the
// classroom list sends them to /welcome until they finish or skip it.

const key = (userId: string) => `inferoom:onboarded:${userId}`

export function isOnboarded(userId: string) {
  try {
    return localStorage.getItem(key(userId)) !== null
  } catch {
    return true
  }
}

export function markOnboarded(userId: string) {
  try {
    localStorage.setItem(key(userId), '1')
  } catch {
    // Private mode: the classroom list simply shows its empty state next time.
  }
}
