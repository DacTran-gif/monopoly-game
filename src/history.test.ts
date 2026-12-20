import { describe, expect, it } from 'vitest'
import { initGame } from './engine/gameEngine'
import { popHistory, pushHistory } from './history'
import type { Session } from './savedGame'

function session(seed: number): Session {
  return { game: initGame(['An', 'Bình'], seed), tokenColors: ['#aa3545', '#2a5eb2'] }
}

describe('Lịch sử hoàn tác', () => {
  it('lấy ván gần nhất trước và giữ nguyên mảng đầu vào', () => {
    const first = session(1)
    const second = session(2)
    const original = [first]
    const stack = pushHistory(original, second)
    expect(original).toEqual([first])
    const result = popHistory(stack)
    expect(result.session).toBe(second)
    expect(stack).toEqual([first, second])
    expect(popHistory(result.stack)).toEqual({ session: first, stack: [] })
  })

  it('không có ván để khôi phục khi lịch sử rỗng', () => {
    expect(popHistory([])).toEqual({ session: undefined, stack: [] })
  })

  it('chỉ giữ 20 bước gần nhất khi vượt giới hạn', () => {
    const sessions = Array.from({ length: 23 }, (_, index) => session(index))
    let stack: Session[] = []
    for (const item of sessions) stack = pushHistory(stack, item)
    expect(stack).toEqual(sessions.slice(3))
    expect(pushHistory(stack, session(24), 50)).toHaveLength(20)
  })

  it('tôn trọng giới hạn nhỏ hơn', () => {
    const next = session(2)
    expect(pushHistory([session(1)], next, 1)).toEqual([next])
    expect(pushHistory([], next, 0)).toEqual([])
  })
})
