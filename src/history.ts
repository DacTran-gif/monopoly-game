import type { Session } from './savedGame'

const maxSteps = 20

export function pushHistory(stack: readonly Session[], session: Session, limit = maxSteps): Session[] {
  const capacity = Math.min(maxSteps, Math.floor(limit))
  return capacity > 0 ? [...stack, session].slice(-capacity) : []
}

export function popHistory(stack: readonly Session[]) {
  return { session: stack.at(-1), stack: stack.slice(0, -1) }
}
