import { describe, expect, it } from 'vitest'
import { getBotAction } from '../botAI'
import {
  applyAction,
  buildHouse, buyProperty, endTurn, initGame, mortgageProperty, rollDiceAndMove,
  sellHouse, unmortgageProperty, useJailCard,
} from '../gameEngine'

describe('Hiệu ứng của thao tác vừa thực hiện', () => {
  it('ghi xúc xắc, từng lần di chuyển và thẻ theo thứ tự', () => {
    const state = initGame(['An', 'Bình'])
    const card = { kind: 'back', spaces: 3, text: 'Lùi ba ô.' } as const
    state.decks.chance = [card]
    const rolled = rollDiceAndMove(state, [3, 4])
    expect(state).toMatchObject({ actionId: 0, effects: [] })
    expect(rolled.actionId).toBe(1)
    expect(rolled.effects).toEqual([
      { type: 'dice', playerId: 0, dice: [3, 4] },
      { type: 'move', playerId: 0, from: 0, to: 7, steps: 7 },
      { type: 'card', playerId: 0, deck: 'chance', text: card.text },
      { type: 'move', playerId: 0, from: 7, to: 4, steps: -3 },
      { type: 'cash', playerId: 0, amount: -100_000_000 },
      { type: 'pot', amount: 100_000_000 },
    ])
    expect(rollDiceAndMove(rolled)).toBe(rolled)
    expect(endTurn(rolled)).toMatchObject({ actionId: 2, effects: [] })
  })

  it('ghi hai khoản tiền thuê đối ứng cho người thuê và chủ đất', () => {
    const state = initGame(['An', 'Bình'])
    state.properties[3] = { ownerId: 1, buildings: 0, mortgaged: false }
    const rolled = rollDiceAndMove(state, [1, 2])
    expect(rolled.effects.filter(effect => effect.type === 'cash')).toEqual([
      { type: 'cash', playerId: 0, amount: -3_500_000 },
      { type: 'cash', playerId: 1, amount: 3_500_000 },
    ])
  })

  it('ghi trạng thái tài sản sau mua, xây, bán, thế chấp và chuộc', () => {
    const bought = buyProperty(rollDiceAndMove(initGame(['An', 'Bình']), [1, 2]))
    expect(bought.effects).toContainEqual({ type: 'buy', playerId: 0, index: 3 })
    const built = buildHouse(bought, 3)
    expect(built.effects).toContainEqual({ type: 'build', playerId: 0, index: 3, buildings: 1 })
    const sold = sellHouse(built, 3)
    expect(sold.effects).toContainEqual({ type: 'build', playerId: 0, index: 3, buildings: 0 })
    const mortgaged = mortgageProperty(sold, 3)
    expect(mortgaged.effects).toContainEqual({ type: 'mortgage', playerId: 0, index: 3, mortgaged: true })
    expect(unmortgageProperty(mortgaged, 3).effects)
      .toContainEqual({ type: 'mortgage', playerId: 0, index: 3, mortgaged: false })
  })

  it('phân biệt bước đi, chuyển thẳng vào tù và ra tù', () => {
    const state = initGame(['An', 'Bình'])
    state.players[0].position = 27
    const jailed = rollDiceAndMove(state, [1, 2])
    expect(jailed.effects.slice(-2)).toEqual([
      { type: 'teleport', playerId: 0, from: 30, to: 10 },
      { type: 'jail', playerId: 0, inJail: true },
    ])
    jailed.turnPhase = 'ROLL'
    jailed.players[0].jailCards = 1
    expect(useJailCard(jailed).effects).toEqual([{ type: 'jail', playerId: 0, inJail: false }])
  })

  it('ghi phá sản trước khi công bố người thắng', () => {
    const state = initGame(['An', 'Bình'])
    state.players[0].cash = 0
    expect(rollDiceAndMove(state, [1, 3]).effects.slice(-2)).toEqual([
      { type: 'bankrupt', playerId: 0 },
      { type: 'win', playerId: 1 },
    ])
  })

  it('đối chiếu biến động tiền và quỹ sau mỗi thao tác trong 200 ván Bot', () => {
    for (let seed = 1; seed <= 200; seed++) {
      let state = initGame(['An', 'Bình', 'Chi', 'Duy'], seed, ['bot', 'bot', 'bot', 'bot'])
      while (state.turnPhase !== 'FINISHED') {
        const action = getBotAction(state)
        const context = `Seed ${seed}, thao tác ${state.actionId + 1}`
        if (!action || state.actionId >= 10_000) throw new Error(`${context} bị kẹt`)
        const next = applyAction(state, action)
        if (next.actionId !== state.actionId + 1) throw new Error(`${context} sai actionId`)

        const cash = state.players.map(() => 0)
        let pot = 0
        for (const effect of next.effects) {
          if (effect.type === 'cash') cash[effect.playerId] += effect.amount
          if (effect.type === 'pot') pot += effect.amount
        }
        const deltas = next.players.map(player => player.cash - state.players[player.id].cash)
        expect(cash, context).toEqual(deltas)
        expect(pot, context).toBe(next.freeParkingPot - state.freeParkingPot)
        state = next
      }
    }
  }, 60_000)
})
