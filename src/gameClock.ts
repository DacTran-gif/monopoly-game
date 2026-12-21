import type { GameState } from './engine/types'

/** Một nhịp đồng hồ cộng tối đa chừng này, để máy ngủ hay tab bị treo không làm mất giờ chơi. */
const maxStepMs = 2_000

export function advanceClock(elapsedMs: number, deltaMs: number): number {
  return elapsedMs + Math.min(Math.max(deltaMs, 0), maxStepMs)
}

export function remainingMs(game: GameState, elapsedMs: number): number | null {
  return game.timeLimitMinutes === null ? null : game.timeLimitMinutes * 60_000 - elapsedMs
}

export function isTimeUp(game: GameState, elapsedMs: number): boolean {
  const remaining = remainingMs(game, elapsedMs)
  return game.winnerId === null && remaining !== null && remaining <= 0
}
