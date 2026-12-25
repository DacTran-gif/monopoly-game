import { describe, expect, it } from 'vitest'
import { STARTING_CASH } from './data/boardData'
import { applyAction, initGame } from './engine/gameEngine'
import type { GameState } from './engine/types'
import { formatDuration, historyRounds, leadSummary, standings, winHeadline, winSummary } from './results'

const million = 1_000_000

function finishedGame(): GameState {
  const game = initGame(['An', 'Bình', 'Chi', 'Dũng'])
  game.players[1].cash = 700 * million
  game.properties[39] = { ownerId: 1, buildings: 5, mortgaged: false }
  game.properties[37] = { ownerId: 1, buildings: 0, mortgaged: false }
  game.players[2].bankrupt = true
  game.players[2].cash = 0
  game.players[3].cash = 1_200 * million
  game.winnerId = 1
  game.turnPhase = 'FINISHED'
  game.round = 4
  return game
}

describe('Xếp hạng cuối ván', () => {
  it('xếp người thắng đầu tiên, rồi theo tổng tài sản, người phá sản cuối cùng', () => {
    const rows = standings(finishedGame())
    expect(rows.map(row => [row.rank, row.player.name])).toEqual([[1, 'Bình'], [2, 'Dũng'], [3, 'An'], [4, 'Chi']])
    expect(rows[0]).toMatchObject({ properties: 2, hotels: 1 })
    expect(rows[3]).toMatchObject({ netWorth: 0, properties: 0, hotels: 0 })
  })

  it('bằng tổng tài sản thì người ngồi trước đứng trên', () => {
    const game = initGame(['An', 'Bình', 'Chi'])
    expect(standings(game).map(row => row.player.name)).toEqual(['An', 'Bình', 'Chi'])
  })
})

describe('Lý do thắng', () => {
  it('ghi chạm mốc khi tổng tài sản của người thắng đạt mốc', () => {
    const game = finishedGame()
    game.players[1].cash = 2_000 * million
    expect(winHeadline(game)).toBe('Chạm mốc 2,5 tỷ')
  })

  it('ghi hết giờ khi người thắng chưa tới mốc', () => {
    const game = applyAction(initGame(['An', 'Bình'], 1, [], { timeLimitMinutes: 20 }), { kind: 'timeUp' })
    expect(winHeadline(game)).toBe('Hết giờ')
  })

  it('ghi kết thúc sớm khi người chơi chủ động kết thúc ván', () => {
    expect(winHeadline(applyAction(initGame(['An', 'Bình'], 1), { kind: 'endEarly' }))).toBe('Kết thúc sớm')
  })

  it('ghi người cuối cùng chưa phá sản', () => {
    const game = finishedGame()
    game.players[0].bankrupt = true
    game.players[3].bankrupt = true
    expect(winHeadline(game)).toBe('Người cuối cùng chưa phá sản')
  })

  it('tóm tắt tài sản, số ô và số khách sạn của người thắng', () => {
    const [winner] = standings(finishedGame())
    expect(winSummary(winner)).toBe('Tổng tài sản 1,58 tỷ với 2 ô tài sản và 1 khách sạn.')
    expect(winSummary({ ...winner, properties: 0, hotels: 0, netWorth: 1_800 * million })).toBe('Tổng tài sản 1,8 tỷ.')
  })
})

describe('Biểu đồ tổng tài sản', () => {
  it('đánh số mốc: bắt đầu là vòng 0, mốc cuối là vòng đang chơi khi kết thúc', () => {
    const game = finishedGame()
    game.worthHistory = [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]]
    expect(historyRounds(game)).toEqual([0, 1, 2, 3, 4])
  })

  it('canh lịch sử bị thiếu đầu (ván nâng cấp từ bản cũ) theo mốc cuối', () => {
    const game = finishedGame()
    game.worthHistory = [[1, 1, 1, 1], [1, 1, 1, 1]]
    expect(historyRounds(game)).toEqual([3, 4])
    const running = initGame(['An', 'Bình'])
    running.round = 3
    running.worthHistory = [[1, 1], [1, 1], [1, 1]]
    expect(historyRounds(running)).toEqual([0, 1, 2])
  })

  it('kể lại người dẫn đầu theo từng đoạn vòng', () => {
    const game = finishedGame()
    const s = STARTING_CASH
    game.worthHistory = [
      [s, s, s, s],
      [s, s, s + 1, s],
      [s, s, s + 2, s],
      [s + 5, s, s, s],
      [s, s + 9, s, s],
    ]
    expect(leadSummary(game)).toBe('Chi dẫn ở vòng 1 và 2, An dẫn ở vòng 3. Bình vượt lên ở vòng 4 và giữ ngôi đầu tới cuối ván.')
  })

  it('gọn lại khi một người dẫn suốt hoặc ngôi đầu đổi chủ quá nhiều lần', () => {
    const game = finishedGame()
    const s = STARTING_CASH
    game.worthHistory = [[s, s, s, s], [s, s + 1, s, s], [s, s + 2, s, s]]
    game.round = 2
    expect(leadSummary(game)).toBe('Bình dẫn đầu từ vòng 1 tới cuối ván.')
    game.worthHistory = [[s, s, s, s], ...[0, 1, 0, 1, 0, 1].map(id => [s, s, s, s].map((v, i) => i === id ? v + 1 : v))]
    game.round = 6
    expect(leadSummary(game)).toBe('Ngôi đầu đổi chủ 5 lần. Bình dẫn từ vòng 6 tới cuối ván.')
    game.worthHistory = [[s, s, s, s]]
    expect(leadSummary(game)).toBe('')
  })
})

describe('formatDuration', () => {
  it('ghi theo phút, thêm giờ khi đủ 60 phút', () => {
    expect(formatDuration(30_000)).toBe('Dưới 1 phút')
    expect(formatDuration(12 * 60_000 + 40_000)).toBe('12 phút')
    expect(formatDuration(65 * 60_000)).toBe('1 giờ 5 phút')
    expect(formatDuration(120 * 60_000)).toBe('2 giờ')
  })
})
