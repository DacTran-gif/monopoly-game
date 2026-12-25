import { describe, expect, it } from 'vitest'
import { STARTING_CASH } from '../../data/boardData'
import { applyAction, endEarly, endTurn, initGame, inferEndReason, placeBid, rollDiceAndMove } from '../gameEngine'

const million = 1_000_000

describe('Kết thúc ván sớm', () => {
  it('người còn chơi có tổng tài sản cao nhất thắng và ghi lý do kết thúc sớm', () => {
    const state = initGame(['An', 'Bình', 'Chi'], 1)
    state.players[1].cash = 900 * million
    state.properties[39] = { ownerId: 1, buildings: 2, mortgaged: false }
    state.players[2].cash = 1_100 * million
    const finished = applyAction(state, { kind: 'endEarly' })
    expect(finished).toMatchObject({ turnPhase: 'FINISHED', winnerId: 1, endReason: 'early', extraRoll: false })
    expect(finished.events.slice(-2)).toEqual(['Ván kết thúc sớm. Bình có tổng tài sản cao nhất: 1.300.000.000đ.', 'Bình thắng ván chơi!'])
    expect(finished.worthHistory.at(-1)).toEqual([STARTING_CASH, 1_300 * million, 1_100 * million])
    expect(state.turnPhase).toBe('ROLL')
  })

  it('bằng tổng tài sản thì người ngồi trước thắng, bỏ qua người đã phá sản', () => {
    const state = initGame(['An', 'Bình', 'Chi'], 1)
    state.players[0].bankrupt = true
    state.players[0].cash = 0
    state.currentPlayer = 1
    expect(endEarly(state).winnerId).toBe(1)
  })

  it('kết thúc giữa phiên đấu giá thì hủy đấu giá', () => {
    const auction = placeBid(endTurn(rollDiceAndMove(initGame(['An', 'Bình', 'Chi'], 1), [1, 2])), 10 * million)
    expect(auction.auction).not.toBeNull()
    expect(endEarly(auction)).toMatchObject({ turnPhase: 'FINISHED', auction: null, trade: null })
  })

  it('ván đã kết thúc thì trả lại đúng trạng thái cũ', () => {
    const finished = endEarly(initGame(['An', 'Bình'], 1))
    expect(endEarly(finished)).toBe(finished)
    expect(applyAction(finished, { kind: 'endEarly' })).toBe(finished)
  })
})

describe('Lý do kết thúc ván', () => {
  it('ghi hết giờ khi hết thời lượng', () => {
    expect(applyAction(initGame(['An', 'Bình'], 1, [], { timeLimitMinutes: 20 }), { kind: 'timeUp' }).endReason).toBe('time')
  })

  it('ghi chạm mốc khi tổng tài sản đạt mốc', () => {
    const state = initGame(['An', 'Bình'], 1)
    state.players[0].cash = 1_670 * million
    state.players[0].position = 37
    state.properties[1] = { ownerId: 0, buildings: 0, mortgaged: false }
    expect(rollDiceAndMove(state, [1, 2])).toMatchObject({ turnPhase: 'FINISHED', winnerId: 0, endReason: 'target' })
  })

  it('ghi người cuối cùng khi đối thủ phá sản', () => {
    const state = initGame(['An', 'Bình'], 1)
    state.players[0].position = 2
    state.players[0].cash = 5 * million
    state.properties = { 5: { ownerId: 1, buildings: 0, mortgaged: false } }
    expect(rollDiceAndMove(state, [1, 2])).toMatchObject({ turnPhase: 'FINISHED', winnerId: 1, endReason: 'lastStanding' })
  })

  it('ván mới chưa có lý do kết thúc', () => {
    expect(initGame(['An', 'Bình'], 1).endReason).toBeNull()
  })

  it('suy ra lý do cho ván đã kết thúc từ trước khi có trường này', () => {
    const timed = { ...applyAction(initGame(['An', 'Bình'], 1, [], { timeLimitMinutes: 20 }), { kind: 'timeUp' }), endReason: null }
    expect(inferEndReason(timed)).toBe('time')
    const last = structuredClone(timed)
    last.players[0].bankrupt = true
    expect(inferEndReason(last)).toBe('lastStanding')
    const rich = structuredClone(timed)
    rich.players[rich.winnerId!].cash = 2_000 * million
    expect(inferEndReason(rich)).toBe('target')
    expect(inferEndReason(initGame(['An', 'Bình'], 1))).toBeNull()
  })
})
