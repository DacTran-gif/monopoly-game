import { describe, expect, it } from 'vitest'
import { loadSession, saveSession } from '../../savedGame'
import { getBotAction } from '../botAI'
import {
  applyAction,
  actingPlayerId, endTurn, initGame, mortgageProperty, passBid, placeBid, rollDiceAndMove,
} from '../gameEngine'

const million = 1_000_000
const tokenColors = ['#123456', '#654321', '#abcdef']
const setup = () => initGame(['An', 'Bình', 'Chi'], 1, ['human', 'human', 'bot'])
const landing = () => rollDiceAndMove(setup(), [1, 2])
const auction = () => endTurn(landing())

describe('Đấu giá', () => {
  it('bắt đầu sau người có lượt, đi vòng qua ghế đầu và bỏ qua người phá sản', () => {
    const state = setup()
    state.currentPlayer = 1
    const buy = rollDiceAndMove(state, [1, 2])
    const next = endTurn(buy)
    expect(next).toMatchObject({ currentPlayer: 1, turnPhase: 'AUCTION',
      auction: { index: 3, highestBid: 0, highestBidderId: null, bidders: [2, 0, 1], turn: 0 } })
    expect(actingPlayerId(next)).toBe(2)
    expect(buy.auction).toBeNull()
    buy.players[2].bankrupt = true
    expect(endTurn(buy).auction?.bidders).toEqual([0, 1])
  })

  it('giữ nguyên state khi giá không hợp lệ hoặc thao tác sai pha', () => {
    const buy = landing()
    expect(placeBid(buy, 10 * million)).toBe(buy)
    expect(passBid(buy)).toBe(buy)
    const state = placeBid(endTurn(buy), 10 * million)
    state.players[2].cash = 20 * million
    for (const amount of [19_999_999, 20_000_001, NaN, Infinity, 19_999_999.5]) {
      expect(placeBid(state, amount)).toBe(state)
    }
    expect(placeBid(state, 20 * million).auction?.highestBidderId).toBe(2)
    expect(endTurn(state)).toBe(state)
    state.properties[1] = { ownerId: 0, buildings: 0, mortgaged: false }
    expect(mortgageProperty(state, 1)).toBe(state)
  })

  it('mọi người bỏ thì ngân hàng giữ ô, người cuối vẫn có thể trả giá', () => {
    const last = passBid(passBid(auction()))
    expect(last.auction?.bidders).toEqual([0])
    const done = passBid(last)
    expect(done).toMatchObject({ auction: null, currentPlayer: 0, turnPhase: 'END' })
    expect(done.properties[3]).toBeUndefined()
    expect(done.effects.map(effect => effect.type)).toEqual(['pass', 'auction_result'])
    expect(placeBid(last, 10 * million).properties[3]?.ownerId).toBe(0)
  })

  it('chỉ thu giá thắng một lần và giữ đúng lượt gốc sau khi đấu vòng', () => {
    const start = auction()
    const first = placeBid(start, 10 * million)
    expect(first.effects).toEqual([{ type: 'bid', index: 3, playerId: 1, amount: 10 * million }])
    const raised = placeBid(passBid(first), 30 * million)
    expect(actingPlayerId(raised)).toBe(1)
    const top = placeBid(raised, 40 * million)
    expect(top.players).toEqual(start.players)
    const done = passBid(top)
    expect(done.properties[3]).toEqual({ ownerId: 1, mortgaged: false, buildings: 0 })
    expect(done.players[1].cash).toBe(start.players[1].cash - 40 * million)
    expect(done.effects).toContainEqual({ type: 'cash', playerId: 1, amount: -40 * million })
    expect(done.freeParkingPot).toBe(start.freeParkingPot)
    expect(done).toMatchObject({ auction: null, currentPlayer: 0, turnPhase: 'END' })
    expect(endTurn(done).currentPlayer).toBe(1)
  })

  it('giữ quyền tung đôi sau đấu giá', () => {
    const state = endTurn(rollDiceAndMove(setup(), [3, 3]))
    const done = passBid(passBid(placeBid(state, 10 * million)))
    expect(endTurn(done)).toMatchObject({ currentPlayer: 0, turnPhase: 'ROLL' })
  })

  it.each([
    [30, 190, false, true],
    [30, 189, false, false],
    [40, 300, false, false],
    [40, 300, true, true],
    [50, 300, true, false],
  ] as const)('bot xét giá %i triệu, tiền mặt %i triệu, đủ bộ %s', (price, cash, completes, bids) => {
    const state = placeBid(auction(), price * million)
    state.players[2].cash = cash * million
    if (completes) state.properties[1] = { ownerId: 2, buildings: 0, mortgaged: false }
    const next = applyAction(state, getBotAction(state)!)
    expect(next.effects[0].type).toBe(bids ? 'bid' : 'pass')
    expect(next.auction?.highestBid).toBe((price + (bids ? 10 : 0)) * million)
    expect(getBotAction(next)).toBeUndefined()
  })

  it.each([1, 2])('nâng bản lưu phiên bản %i với auction rỗng', version => {
    const game = { ...landing(), auction: undefined }
    const raw = JSON.stringify({ version, tokenColors, game })
    expect(loadSession({ getItem: () => raw })?.game).toEqual({
      ...game, auction: null, worthHistory: [], ...(version === 1 ? { effects: [], actionId: 0 } : {}),
    })
  })

  it('tải đúng giữa phiên và từ chối dữ liệu đấu giá sai', () => {
    const game = placeBid(auction(), 10 * million)
    let raw = ''
    saveSession({ game, tokenColors }, { setItem: (_, data) => { raw = data } })
    expect(JSON.parse(raw).version).toBe(7)
    expect(loadSession({ getItem: () => raw })?.game).toEqual(game)
    for (const fields of [{ turn: 4 }, { bidders: [1, 1] }, { highestBidderId: 0 },
      { index: 4 }, { highestBid: 1 }, { highestBid: game.players[1].cash + 1 }]) {
      const bad = { ...game, auction: { ...game.auction, ...fields } }
      expect(loadSession({ getItem: () => JSON.stringify({ version: 3, game: bad, tokenColors }) })).toBeNull()
    }
  })
})
