import { describe, expect, it } from 'vitest'
import type { GameEffect } from '../engine/types'
import { buildTimeline } from './timeline'

const move: GameEffect = { type: 'move', playerId: 0, from: 38, to: 3, steps: 5 }
const effects: GameEffect[] = [
  { type: 'dice', playerId: 0, dice: [2, 3] },
  move,
  { type: 'card', playerId: 0, deck: 'chance', text: 'Nhận thưởng' },
  { type: 'cash', playerId: 0, amount: 100 },
  { type: 'pot', amount: -100 },
]

describe('Hàng đợi hoạt ảnh', () => {
  it('tách năm bước đi qua Xuất Phát thành năm ô', () => {
    const timeline = buildTimeline([move])
    expect(timeline.map(step => step.effect)).toEqual(
      [39, 0, 1, 2, 3].map((to, i) => ({ ...move, from: [38, 39, 0, 1, 2][i], to, steps: 1 })),
    )
  })

  it('đi lùi từng ô qua Xuất Phát', () => {
    expect(buildTimeline([{ ...move, from: 1, to: 39, steps: -2 }]).map(step => step.effect)).toEqual([
      { ...move, from: 1, to: 0, steps: -1 },
      { ...move, from: 0, to: 39, steps: -1 },
    ])
  })

  it('xếp liên tiếp các bước với tổng thời lượng bằng tổng từng bước', () => {
    let elapsed = 0
    for (const step of buildTimeline(effects)) {
      expect(step.start).toBe(elapsed)
      elapsed += step.duration
    }
    expect(elapsed).toBe(600 + 5 * 140 + 900 + 500)
  })

  it('giữ thứ tự và hoàn tất ngay khi mọi thời lượng bằng 0', () => {
    const timeline = buildTimeline(effects, { dice: 0, move: 0, card: 0, cash: 0 })
    expect(timeline).toHaveLength(9)
    for (const step of timeline) expect(step).toMatchObject({ start: 0, duration: 0 })
  })
})
