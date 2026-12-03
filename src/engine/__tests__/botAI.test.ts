import { describe, expect, it } from 'vitest'
import { FREE_PARKING_POSITION, START_SALARY } from '../../data/boardData'
import { getBotAction } from '../botAI'
import { endTurn, initGame, rollDiceAndMove, useJailCard } from '../gameEngine'
import type { GameState, Ownership } from '../types'

const botGame = () => initGame(['Máy', 'An'], 1, ['bot', 'human'])
const asset = (ownerId = 0, buildings = 0, mortgaged = false): Ownership => ({ ownerId, buildings, mortgaged })

function play(state: GameState) {
  const action = getBotAction(state)
  expect(action).toBeDefined()
  const next = action!(state)
  expect(next).not.toBe(state)
  return next
}

function privateJet() {
  const state = botGame()
  state.players[0].position = 19
  state.decks.chance = [{ kind: 'choose_destination', text: 'Chuyên cơ riêng.' }]
  const drawn = rollDiceAndMove(state, [1, 2])
  expect(drawn.turnPhase).toBe('AWAITING_TILE_SELECTION')
  return drawn
}

describe('Bot điều khiển người chơi', () => {
  it('chỉ điều khiển bot đang hoạt động', () => {
    const state = botGame()
    expect(state.players.map(player => player.kind)).toEqual(['bot', 'human'])
    expect(getBotAction(state)).toBe(rollDiceAndMove)
    expect(getBotAction({ ...state, currentPlayer: 1 })).toBeUndefined()
    expect(getBotAction({ ...state, turnPhase: 'FINISHED' })).toBeUndefined()
    state.players[0].bankrupt = true
    expect(getBotAction(state)).toBeUndefined()
    const oldState = initGame(['An', 'Bình'])
    delete oldState.players[0].kind
    expect(getBotAction(oldState)).toBeUndefined()
  })

  it('kết thúc lượt bot vừa phá sản khi ván vẫn còn người chơi', () => {
    const state = initGame(['Máy', 'An', 'Bình'], 1, ['bot', 'human', 'human'])
    state.turnPhase = 'END'
    state.players[0].bankrupt = true
    expect(getBotAction(state)).toBe(endTurn)
    expect(play(state).currentPlayer).toBe(1)
  })

  it('dùng thẻ ra tù trước khi tung và tự tung nếu hết thẻ', () => {
    const state = botGame()
    Object.assign(state.players[0], { inJail: true, position: 10, jailCards: 1 })
    expect(getBotAction(state)).toBe(useJailCard)
    const released = play(state)
    expect(released.players[0]).toMatchObject({ inJail: false, jailCards: 0 })
    expect(state.players[0]).toMatchObject({ inJail: true, jailCards: 1 })
    expect(getBotAction(released)).toBe(rollDiceAndMove)

    state.players[0].jailCards = 0
    expect(getBotAction(state)).toBe(rollDiceAndMove)
  })

  it.each([
    [185_000_001, true],
    [185_000_000, false],
    [184_999_999, false],
  ])('chỉ mua ô giá 35 triệu từ số dư %i nếu còn hơn 150 triệu', (cash, purchased) => {
    const state = rollDiceAndMove(botGame(), [1, 2])
    expect(state.turnPhase).toBe('BUY')
    state.players[0].cash = cash
    const next = play(state)
    expect(next.players[0].cash).toBe(purchased ? cash - 35_000_000 : cash)
    expect(next.properties[3]?.ownerId).toBe(purchased ? 0 : undefined)
    expect(next.currentPlayer).toBe(purchased ? 0 : 1)
  })

  it('xây ngay trên ô mới mua mà không cần đủ bộ màu, giữ tiền mặt an toàn', () => {
    const state = rollDiceAndMove(botGame(), [1, 2])
    state.players[0].cash = 210_000_001
    state.properties[6] = asset()
    const purchased = play(state)
    const built = play(purchased)
    expect(built.properties[3]?.buildings).toBe(1)
    expect(built.properties[6]?.buildings).toBe(0)
    expect(built.players[0].cash).toBe(150_000_001)
    expect(getBotAction(built)).toBe(endTurn)
  })

  it('xây đồng đều trên các ô cùng nhóm, bỏ qua đất thế chấp', () => {
    const state = botGame()
    state.turnPhase = 'END'
    state.players[0].cash = 201_000_000
    state.properties = { 1: asset(0, 1), 3: asset(), 6: asset(0, 0, true) }
    const first = play(state)
    expect(first.properties[1]?.buildings).toBe(1)
    expect(first.properties[3]?.buildings).toBe(1)
    const second = play(first)
    expect(second.properties[1]?.buildings).toBe(2)
    expect(second.properties[3]?.buildings).toBe(1)
    expect(second.properties[6]?.buildings).toBe(0)
    expect(getBotAction(second)).toBe(endTurn)
  })

  it('tôn trọng lượt tung thêm rồi chuyển quyền khi hết lượt', () => {
    const state = botGame()
    state.decks.community_chest = []
    const doubles = rollDiceAndMove(state, [1, 1])
    const extra = play(doubles)
    expect(extra).toMatchObject({ currentPlayer: 0, turnPhase: 'ROLL', consecutiveDoubles: 1 })
    const bought = play(rollDiceAndMove(extra, [1, 2]))
    expect(bought.properties[5]?.ownerId).toBe(0)
    const next = play(bought)
    expect(next).toMatchObject({ currentPlayer: 1, turnPhase: 'ROLL', consecutiveDoubles: 0 })
    expect(getBotAction(next)).toBeUndefined()
  })

  it('dùng chuyên cơ để mua Đất Biển còn trống, tính tiền nhận khi qua Xuất Phát', () => {
    const state = privateJet()
    state.players[0].cash = 175_000_000
    const landed = play(state)
    expect(landed.players[0]).toMatchObject({ position: 5, cash: 175_000_000 + START_SALARY })
    expect(landed.turnPhase).toBe('BUY')
    expect(play(landed).properties[5]?.ownerId).toBe(0)
  })

  it('dùng chuyên cơ để ưu tiên ô đất chưa có chủ đắt nhất nếu đã hết Đất Biển', () => {
    const state = privateJet()
    state.properties = { 5: asset(1), 15: asset(1), 25: asset(1), 35: asset(1), 39: asset(1) }
    const landed = play(state)
    expect(landed.players[0].position).toBe(37)
    expect(landed.turnPhase).toBe('BUY')
  })

  it('dùng chuyên cơ đến Bãi Đỗ Xe nếu quỹ đủ lớn', () => {
    const state = privateJet()
    const cash = state.players[0].cash
    state.freeParkingPot = 150_000_000
    const parked = play(state)
    expect(parked.players[0]).toMatchObject({ position: FREE_PARKING_POSITION, cash: cash + START_SALARY + 150_000_000 })
    expect(parked.freeParkingPot).toBe(0)
  })

  it('chọn Xuất Phát khi quỹ thấp và không đủ tiền mua đất', () => {
    const state = privateJet()
    state.players[0].cash = 0
    const landed = play(state)
    expect(landed.players[0]).toMatchObject({ position: 0, cash: START_SALARY })
  })
})
