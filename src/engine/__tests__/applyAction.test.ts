import { describe, expect, it } from 'vitest'
import {
  acceptTrade, applyAction, buildHouse, buyProperty, endByTime, endEarly, endTurn, initGame, mortgageProperty,
  passBid, payJailFine, placeBid, proposeTrade, rejectTrade, rollDiceAndMove, selectTargetTile,
  sellHouse, unmortgageProperty, useJailCard,
} from '../gameEngine'
import type { GameAction, GameState, TradeOffer } from '../types'

const start = initGame(['An', 'Bình'], 42)
const buy = rollDiceAndMove(start, [1, 2])
const owned = buyProperty(buy)
const auction = endTurn(buy)
const jailed = structuredClone(start)
Object.assign(jailed.players[0], { position: 10, inJail: true, jailCards: 1 })
const offer: TradeOffer = {
  fromId: 0, toId: 1,
  give: { properties: [3], cash: 0, jailCards: 0 },
  take: { properties: [], cash: 30_000_000, jailCards: 0 },
}
const pending = proposeTrade(owned, offer)

type Cases = {
  [K in GameAction['kind']]: {
    state: GameState
    action: Extract<GameAction, { kind: K }>
    direct: (state: GameState) => GameState
  }
}

const cases: Cases = {
  roll: { state: start, action: { kind: 'roll' }, direct: rollDiceAndMove },
  buy: { state: buy, action: { kind: 'buy' }, direct: buyProperty },
  endTurn: { state: buy, action: { kind: 'endTurn' }, direct: endTurn },
  build: { state: owned, action: { kind: 'build', index: 3 }, direct: s => buildHouse(s, 3) },
  sell: { state: buildHouse(owned, 3), action: { kind: 'sell', index: 3 }, direct: s => sellHouse(s, 3) },
  mortgage: { state: owned, action: { kind: 'mortgage', index: 3 }, direct: s => mortgageProperty(s, 3) },
  unmortgage: {
    state: mortgageProperty(owned, 3), action: { kind: 'unmortgage', index: 3 },
    direct: s => unmortgageProperty(s, 3),
  },
  payJailFine: { state: jailed, action: { kind: 'payJailFine' }, direct: payJailFine },
  useJailCard: { state: jailed, action: { kind: 'useJailCard' }, direct: useJailCard },
  selectTile: {
    state: { ...start, turnPhase: 'AWAITING_TILE_SELECTION' },
    action: { kind: 'selectTile', index: 5 }, direct: s => selectTargetTile(s, 5),
  },
  placeBid: {
    state: auction, action: { kind: 'placeBid', amount: 20_000_000 }, direct: s => placeBid(s, 20_000_000),
  },
  passBid: { state: auction, action: { kind: 'passBid' }, direct: passBid },
  proposeTrade: { state: owned, action: { kind: 'proposeTrade', offer }, direct: s => proposeTrade(s, offer) },
  acceptTrade: { state: pending, action: { kind: 'acceptTrade' }, direct: acceptTrade },
  rejectTrade: { state: pending, action: { kind: 'rejectTrade' }, direct: rejectTrade },
  timeUp: {
    state: initGame(['An', 'Bình'], 42, [], { timeLimitMinutes: 20 }), action: { kind: 'timeUp' }, direct: endByTime,
  },
  endEarly: { state: start, action: { kind: 'endEarly' }, direct: endEarly },
}

describe('applyAction', () => {
  for (const { state, action, direct } of Object.values(cases)) {
    it(`${action.kind} qua JSON cho kết quả giống hàm trực tiếp`, () => {
      const before = structuredClone(state)
      const expected = direct(state)
      expect(expected).not.toBe(state)
      expect(applyAction(state, JSON.parse(JSON.stringify(action)))).toStrictEqual(expected)
      expect(state).toStrictEqual(before)
    })
  }

  it('trả về đúng state cũ khi thao tác không hợp lệ', () => {
    expect(applyAction(start, { kind: 'buy' })).toBe(start)
  })
})
