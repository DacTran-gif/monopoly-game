import { describe, expect, it } from 'vitest'
import { applyAction, endTurn, rollDiceAndMove } from '../engine/gameEngine'
import type { GameAction } from '../engine/types'
import { canAct, guestAction, guestState, hostAction, hostBotAction, hostPresent, initialSession, stateMessage } from './protocol'

const seats = [
  { id: 'host', name: 'An', color: '#aa3545', bot: false },
  { id: 'guest', name: 'Bình', color: '#2a5eb2', bot: false },
  { id: 'bot-1', name: 'Máy', color: '#267143', bot: true },
]
const start = () => initialSession(seats, 7)
const roll = { kind: 'roll' } as const

describe('Đồng bộ phòng', () => {
  it('tạm dừng khi chủ phòng mất kết nối, không đổi chủ theo thứ tự Presence', () => {
    const host = { ...seats[0], host: true, bots: 1, joined: 1, started: seats }
    const other = { ...host, id: 'other' }
    expect(hostPresent(seats, [])).toBe(false)
    expect(hostPresent(seats, [other])).toBe(false)
    expect(hostPresent(seats, [other, host])).toBe(true)
  })

  it('khách chỉ gửi dữ liệu, chủ phòng áp dụng đúng thao tác cho ghế được quyền chơi', () => {
    const session = start()
    session.game.currentPlayer = 1
    const message = guestAction(session, seats, 'guest', roll)!
    expect(message).toEqual({ clientId: 'guest', action: roll })
    expect(session.game.actionId).toBe(0)
    const next = hostAction(session, seats, message)
    expect(next.game).toEqual(applyAction(session.game, roll))
    expect(next.tokenColors).toEqual(session.tokenColors)
    expect(session.game.actionId).toBe(0)
  })

  it('bỏ qua sai ghế, người xem, sai pha và thao tác không nhận diện', () => {
    const session = start()
    for (const id of ['guest', 'unknown', 'bot-1']) {
      expect(guestAction(session, seats, id, roll)).toBeUndefined()
      expect(hostAction(session, seats, { clientId: id, action: roll })).toBe(session)
    }
    for (const action of [{ kind: 'buy' }, { kind: 'other' }, null, { kind: 'proposeTrade' }, { kind: 'endEarly' }, { kind: 'timeUp' }]) {
      expect(hostAction(session, seats, { clientId: 'host', action: action as GameAction })).toBe(session)
    }
  })

  it('xét người trả giá thay vì người đang tới lượt', () => {
    const session = start()
    session.game = endTurn(rollDiceAndMove(session.game, [1, 2]))
    const action = { kind: 'placeBid', amount: 10_000_000 } as const
    expect(canAct(session, seats, 'host')).toBe(false)
    const next = hostAction(session, seats, { clientId: 'guest', action })
    expect(next.game.auction?.highestBidderId).toBe(1)
    expect(next.game.currentPlayer).toBe(0)
  })

  it('chỉ người nhận được phản hồi giao dịch', () => {
    const pending = hostAction(start(), seats, { clientId: 'host', action: {
      kind: 'proposeTrade', offer: {
        fromId: 0, toId: 1, give: { cash: 200, jailCards: 0, properties: [] },
        take: { cash: 100, jailCards: 0, properties: [] },
      },
    } })
    const action = { kind: 'acceptTrade' } as const
    expect(pending.game.trade).not.toBeNull()
    expect(hostAction(pending, seats, { clientId: 'host', action })).toBe(pending)
    expect(hostAction(pending, seats, { clientId: 'guest', action }).game.trade).toBeNull()
  })

  it('không cho bản tin của khách điều khiển bot', () => {
    const session = start()
    expect(hostBotAction(session, seats, roll)).toBe(session)
    session.game.currentPlayer = 2
    expect(hostAction(session, seats, { clientId: 'bot-1', action: roll })).toBe(session)
    expect(hostBotAction(session, seats, roll).game.actionId).toBe(1)
  })

  it('đồng bộ đầy đủ khi vào muộn, bỏ qua bản trùng, cũ hoặc sai chủ phòng', () => {
    const session = start()
    const next = hostAction(session, seats, { clientId: 'host', action: roll })
    const message = JSON.parse(JSON.stringify(stateMessage(next, 'host')))
    const restored = guestState(null, seats, message)
    expect(restored).toEqual(next)
    expect(guestState(restored, seats, message)).toBe(restored)
    expect(guestState(restored, seats, stateMessage(session, 'host'))).toBe(restored)
    expect(guestState(session, seats, stateMessage(next, 'guest'))).toBe(session)
    expect(guestState(session, seats, { ...message, game: {} })).toBe(session)
    expect(guestState(session, seats, { ...message, tokenColors: [] })).toBe(session)
    expect(guestState(session, seats, message)).toEqual(next)
  })
})
