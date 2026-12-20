import { board } from '../data/boardData'
import type { GameEffect } from '../engine/types'

export type Durations = Partial<Record<GameEffect['type'], number>>
export const defaultDurations = { dice: 600, move: 140, card: 900, cash: 500 }

export interface TimelineStep {
  effect: GameEffect
  start: number
  duration: number
}

export function buildTimeline(effects: readonly GameEffect[], durations: Durations = {}): TimelineStep[] {
  const timing: Durations = { ...defaultDurations, ...durations }
  const timeline: TimelineStep[] = []
  let start = 0
  function append(effect: GameEffect) {
    const duration = timing[effect.type] ?? 0
    timeline.push({ effect, start, duration })
    start += duration
  }

  for (const effect of effects) {
    if (effect.type !== 'move') {
      append(effect)
      continue
    }
    const direction = Math.sign(effect.steps)
    let from = effect.from
    for (let i = 0; i < Math.abs(effect.steps); i++) {
      const to = (from + direction + board.length) % board.length
      append({ ...effect, from, to, steps: direction })
      from = to
    }
  }
  return timeline
}
