import { describe, expect, it } from 'vitest'
import { initGame } from './engine/gameEngine'
import { advanceClock, isTimeUp, remainingMs } from './gameClock'

const limited = () => initGame(['An', 'Bình'], 1, [], { timeLimitMinutes: 20 })

describe('Đồng hồ ván', () => {
  it('cộng thời gian trôi qua nhưng không quá 2 giây mỗi nhịp', () => {
    expect(advanceClock(10_000, 1_000)).toBe(11_000)
    expect(advanceClock(10_000, 60_000)).toBe(12_000)
    expect(advanceClock(10_000, -500)).toBe(10_000)
  })

  it('tính thời gian còn lại, không có khi ván không giới hạn', () => {
    expect(remainingMs(limited(), 5 * 60_000)).toBe(15 * 60_000)
    expect(remainingMs(initGame(['An', 'Bình']), 5 * 60_000)).toBeNull()
  })

  it('báo hết giờ khi chạm thời lượng và ván chưa kết thúc', () => {
    expect(isTimeUp(limited(), 20 * 60_000 - 1)).toBe(false)
    expect(isTimeUp(limited(), 20 * 60_000)).toBe(true)
    expect(isTimeUp(initGame(['An', 'Bình']), 99 * 60_000)).toBe(false)
    const finished = { ...limited(), winnerId: 0, turnPhase: 'FINISHED' as const }
    expect(isTimeUp(finished, 30 * 60_000)).toBe(false)
  })
})
