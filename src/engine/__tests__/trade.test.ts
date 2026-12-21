import { describe, expect, it } from 'vitest'
import { loadSession, saveSession } from '../../savedGame'
import { JAIL_FINE } from '../../data/boardData'
import { getBotAction } from '../botAI'
import {
  acceptTrade, actingPlayerId, endTurn, initGame, mortgageProperty, payJailFine, proposeTrade,
  rejectTrade, rollDiceAndMove, useJailCard,
} from '../gameEngine'
import type { TradeOffer, TradeSide } from '../types'

const million = 1_000_000
const tokenColors = ['#111111', '#222222']
const asset = (ownerId: number, mortgaged = false) => ({ ownerId, buildings: 0, mortgaged })
const side = (cash = 0, properties: number[] = [], jailCards = 0): TradeSide => ({ cash, properties, jailCards })
const offer = (give = side(10, [1], 1), take = side(5, [5])): TradeOffer => ({ fromId: 0, toId: 1, give, take })

function setup(bot = false) {
  const game = initGame(['An', 'Bình'], 1, ['human', bot ? 'bot' : 'human'])
  game.players[0].jailCards = 1
  game.properties = { 1: asset(0, true), 5: asset(1) }
  return game
}

describe('Giao dịch giữa người chơi', () => {
  it.each(['ROLL', 'END'] as const)('chuyển quyền phản hồi rồi trở về pha %s', phase => {
    const state = setup()
    state.turnPhase = phase
    const proposal = offer()
    const pending = proposeTrade(state, proposal)
    proposal.give.properties.length = 0
    expect(state.trade).toBeNull()
    expect(pending.trade).toEqual(offer())
    expect(actingPlayerId(pending)).toBe(1)
    expect(pending.currentPlayer).toBe(0)
    expect(proposeTrade(pending, offer())).toBe(pending)
    expect(endTurn(pending)).toBe(pending)
    expect(rollDiceAndMove(pending)).toBe(pending)
    const result = rejectTrade(pending)
    expect(actingPlayerId(result)).toBe(0)
    expect(result).toMatchObject({ trade: null, turnPhase: phase, players: state.players, properties: state.properties })
    expect(result.events.at(-1)).toContain('từ chối')
    expect(acceptTrade(result)).toBe(result)
    expect(rejectTrade(result)).toBe(result)
  })

  it('chuyển tài sản, thẻ và tiền hai chiều, giữ thế chấp và đối soát hiệu ứng', () => {
    const pending = proposeTrade(setup(), offer())
    const result = acceptTrade(pending)
    expect(result.trade).toBeNull()
    expect(pending.properties[1]).toEqual(asset(0, true))
    expect(result.properties).toEqual({ 1: asset(1, true), 5: asset(0) })
    expect(result.players.map(p => p.jailCards)).toEqual([0, 1])
    expect(result.players.map(p => p.cash - pending.players[p.id].cash)).toEqual([-5, 5])
    for (const player of result.players) {
      const delta = result.effects.reduce((sum, e) =>
        e.type === 'cash' && e.playerId === player.id ? sum + e.amount : sum, 0)
      expect(delta).toBe(player.cash - pending.players[player.id].cash)
    }
    expect(result.actionId).toBe(2)
    expect(result.freeParkingPot).toBe(pending.freeParkingPot)
  })

  it('khóa quản lý tài sản và ra tù khi đang chờ', () => {
    const game = setup()
    game.properties[12] = asset(0)
    game.players[0].inJail = true
    const pending = proposeTrade(game, offer())
    expect(mortgageProperty(pending, 12)).toBe(pending)
    expect(payJailFine(pending)).toBe(pending)
    expect(useJailCard(pending)).toBe(pending)
  })

  it('từ chối sai người, sai pha, người phá sản và đề nghị không đủ tài sản', () => {
    const state = setup()
    for (const bad of [
      { ...offer(), fromId: 1, toId: 0, give: offer().take, take: offer().give },
      { ...offer(), toId: 0 }, { ...offer(), toId: 5 },
      offer(side()), offer(undefined, side()), offer(side(1, [5])), offer(side(1, [1, 1])),
      offer(side(-1)), offer(side(1.5)), offer(side(NaN)), offer(side(state.players[0].cash + 1)),
      offer(side(0, [], 2)), offer(undefined, side(0, [], 1)), offer(undefined, side(0, [1])),
    ]) expect(proposeTrade(state, bad)).toBe(state)
    for (const phase of ['BUY', 'AUCTION', 'FINISHED', 'AWAITING_TILE_SELECTION'] as const) {
      const other = { ...state, turnPhase: phase }
      expect(proposeTrade(other, offer())).toBe(other)
    }
    for (const id of [0, 1]) {
      const other = setup()
      other.players[id].bankrupt = true
      expect(proposeTrade(other, offer())).toBe(other)
    }
  })

  it('không giao dịch đất nếu ô cùng màu của người khác có công trình', () => {
    const state = setup()
    state.properties[3] = { ...asset(1), buildings: 1 }
    expect(proposeTrade(state, offer())).toBe(state)
  })

  it('bot chấp nhận đúng ngưỡng 110% và từ chối dưới ngưỡng', () => {
    const game = setup(true)
    const decide = (amount: number) => getBotAction(proposeTrade(game, offer(side(amount), side(0, [5]))))
    expect(decide(110 * million)).toEqual({ kind: 'acceptTrade' })
    expect(decide(110 * million - 1)).toEqual({ kind: 'rejectTrade' })
    expect(getBotAction(proposeTrade(game, offer(side(0, [], 1), side(JAIL_FINE / 2))))).toEqual({ kind: 'acceptTrade' })
  })

  it('bot tính thế chấp, thưởng đủ bộ và bảo vệ bộ màu đang có', () => {
    const game = setup(true)
    const proposal = offer(side(0, [1]), side(20 * million))
    expect(getBotAction(proposeTrade(game, proposal))).toEqual({ kind: 'rejectTrade' })
    game.properties[3] = asset(1)
    expect(getBotAction(proposeTrade(game, proposal))).toEqual({ kind: 'acceptTrade' })
    game.properties[1] = asset(1)
    expect(getBotAction(proposeTrade(game, offer(side(500 * million), side(0, [3]))))).toEqual({ kind: 'rejectTrade' })
  })

  it('bot tính cả bộ màu mà đối tác sẽ hoàn thành', () => {
    const game = setup(true)
    game.properties[3] = asset(1)
    expect(getBotAction(proposeTrade(game, offer(side(40 * million), side(0, [3]))))).toEqual({ kind: 'rejectTrade' })
  })

  it('khôi phục đề nghị, loại bỏ bản lưu sai và chuyển bản cũ sang trade rỗng', () => {
    const game = proposeTrade(setup(), offer())
    let raw = ''
    saveSession({ game, tokenColors }, { setItem: (_, value) => { raw = value } })
    expect(JSON.parse(raw).version).toBe(6)
    expect(loadSession({ getItem: () => raw })?.game).toEqual(game)
    function restore(version: number, trade: unknown) {
      return loadSession({ getItem: () => JSON.stringify({ version, tokenColors, game: { ...game, trade } }) })
    }
    for (const bad of [undefined, {}, offer(side()), offer(side(0, [5])), { ...offer(), toId: 0 }]) {
      expect(restore(4, bad)).toBeNull()
    }
    expect(restore(3, undefined)?.game).toEqual({ ...game, trade: null, worthHistory: [] })
  })
})
