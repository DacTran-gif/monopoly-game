import { describe, expect, it } from 'vitest'
import { board, JAIL_FINE, FREE_PARKING_POSITION, START_SALARY } from '../../data/boardData'
import { chooseBotAction, defaultBotConfig, getBasicBotAction, getBotAction, type BotConfig } from '../botAI'
import { applyAction, initGame, rollDiceAndMove } from '../gameEngine'
import type { GameState, Ownership } from '../types'

const botGame = () => initGame(['Máy', 'An'], 1, ['bot', 'human'])
const asset = (ownerId = 0, buildings = 0, mortgaged = false): Ownership => ({ ownerId, buildings, mortgaged })

function play(state: GameState, strategy = getBotAction) {
  const action = strategy(state)
  expect(action).toBeDefined()
  const next = applyAction(state, action!)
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
    expect(getBotAction(state)).toEqual({ kind: 'roll' })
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
    expect(getBotAction(state)).toEqual({ kind: 'endTurn' })
    expect(play(state).currentPlayer).toBe(1)
  })

  it('Bot cũ: dùng thẻ ra tù trước khi tung và tự tung nếu hết thẻ', () => {
    const state = botGame()
    Object.assign(state.players[0], { inJail: true, position: 10, jailCards: 1 })
    expect(getBasicBotAction(state)).toEqual({ kind: 'useJailCard' })
    const released = play(state, getBasicBotAction)
    expect(released.players[0]).toMatchObject({ inJail: false, jailCards: 0 })
    expect(state.players[0]).toMatchObject({ inJail: true, jailCards: 1 })
    expect(getBasicBotAction(released)).toEqual({ kind: 'roll' })

    state.players[0].jailCards = 0
    expect(getBasicBotAction(state)).toEqual({ kind: 'roll' })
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
    expect(next.currentPlayer).toBe(0)
    expect(next.turnPhase).toBe(purchased ? 'END' : 'AUCTION')
  })

  it('Bot cũ: xây ngay trên ô mới mua mà không cần đủ bộ màu, giữ tiền mặt an toàn', () => {
    const state = rollDiceAndMove(botGame(), [1, 2])
    state.players[0].cash = 210_000_001
    state.properties[6] = asset()
    const purchased = play(state, getBasicBotAction)
    const built = play(purchased, getBasicBotAction)
    expect(built.properties[3]?.buildings).toBe(1)
    expect(built.properties[6]?.buildings).toBe(0)
    expect(built.players[0].cash).toBe(150_000_001)
    expect(getBasicBotAction(built)).toEqual({ kind: 'endTurn' })
  })

  it('Bot cũ: xây đồng đều trên các ô cùng nhóm, bỏ qua đất thế chấp', () => {
    const state = botGame()
    state.turnPhase = 'END'
    state.players[0].cash = 201_000_000
    state.properties = { 1: asset(0, 1), 3: asset(), 6: asset(0, 0, true) }
    const first = play(state, getBasicBotAction)
    expect(first.properties[1]?.buildings).toBe(1)
    expect(first.properties[3]?.buildings).toBe(1)
    const second = play(first, getBasicBotAction)
    expect(second.properties[1]?.buildings).toBe(2)
    expect(second.properties[3]?.buildings).toBe(1)
    expect(second.properties[6]?.buildings).toBe(0)
    expect(getBasicBotAction(second)).toEqual({ kind: 'endTurn' })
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

function checkRule(state: GameState, rule: keyof BotConfig) {
  const off = { buyToCompleteSet: false, unmortgage: false, payJailEarly: false, buildByRentGain: false }
  const basic = getBasicBotAction(state)
  const upgraded = getBotAction(state, { ...defaultBotConfig, [rule]: true })
  expect(upgraded).not.toEqual(basic)
  expect(getBotAction(state, off)).toEqual(basic)
  expect(getBotAction(state, { ...off, [rule]: true })).toEqual(upgraded)
  expect(getBotAction(state, { ...defaultBotConfig, [rule]: false })).toEqual(basic)
}

describe('Chiến thuật bot mới', () => {
  it('chỉ hạ dự trữ xuống 50 triệu khi mua được ô cuối của bộ màu', () => {
    const state = rollDiceAndMove(botGame(), [1, 2])
    state.players[0].cash = 85_000_000
    expect(getBotAction(state)).toEqual({ kind: 'endTurn' })
    state.properties[1] = asset()
    checkRule(state, 'buyToCompleteSet')
    expect(getBotAction(state)).toEqual({ kind: 'buy' })
    expect(getBasicBotAction(state)).toEqual({ kind: 'endTurn' })
    state.players[0].cash--
    expect(getBotAction(state)).toEqual({ kind: 'endTurn' })
  })

  it('chuộc bộ màu đủ trước, chỉ chuộc khi còn trên 150 triệu', () => {
    const state = botGame()
    state.properties = { 1: asset(0, 0, true), 37: asset(), 39: asset(0, 0, true) }
    checkRule(state, 'unmortgage')
    const next = play(state)
    expect(next.properties[39]?.mortgaged).toBe(false)
    expect(next.properties[1]?.mortgaged).toBe(true)
    next.players[0].cash = 166_500_000
    expect(getBotAction(next)).toEqual({ kind: 'roll' })
    next.players[0].cash++
    expect(play(next).properties[1]?.mortgaged).toBe(false)
  })

  it('mặc định chỉ tắt nộp phạt sớm và vẫn dùng thẻ ra tù', () => {
    expect(defaultBotConfig).toEqual({
      buyToCompleteSet: true, unmortgage: true, payJailEarly: false, buildByRentGain: true,
    })
    const state = botGame()
    Object.assign(state.players[0], { inJail: true, position: 10, cash: JAIL_FINE })
    expect(getBotAction(state)).toEqual({ kind: 'roll' })
    state.players[0].jailCards = 1
    expect(getBotAction(state)).toEqual({ kind: 'useJailCard' })
  })

  it('khi bật payJailEarly, nộp phạt ngay ở lượt tù đầu khi còn đúng 10 ô mua được và vừa đủ tiền', () => {
    const state = botGame()
    const config = { ...defaultBotConfig, payJailEarly: true }
    const player = state.players[0]
    Object.assign(player, { inJail: true, position: 10, cash: JAIL_FINE })
    const spaces = board.filter(space => 'price' in space)
    for (const space of spaces.slice(10)) state.properties[space.index] = asset(1)
    checkRule(state, 'payJailEarly')
    expect(getBotAction(state, config)).toEqual({ kind: 'payJailFine' })
    player.cash--
    expect(getBotAction(state, config)).toEqual({ kind: 'roll' })
    player.cash++
    player.jailTurns = 1
    expect(getBotAction(state, config)).toEqual({ kind: 'roll' })
    player.jailTurns = 0
    state.properties[spaces[9].index] = asset(1)
    expect(getBotAction(state, config)).toEqual({ kind: 'roll' })
  })

  it('ưu tiên hiệu suất tăng tiền thuê thay vì vị trí hiện tại hoặc mức tăng tuyệt đối', () => {
    const state = botGame()
    state.turnPhase = 'END'
    state.players[0].position = 3
    state.properties = { 3: asset(), 6: asset(0, 1), 39: asset() }
    checkRule(state, 'buildByRentGain')
    const next = play(state)
    expect(next.properties[6]?.buildings).toBe(2)
    expect(next.properties[39]?.buildings).toBe(0)
    expect(next.properties[3]?.buildings).toBe(0)
    state.properties[8] = asset()
    expect(play(state).properties[6]?.buildings).toBe(1)
  })
})

it('dùng bot cũ trong game khi hai chiến thuật chọn thao tác khác nhau', () => {
  const state = botGame()
  state.properties[1] = asset(0, 0, true)
  expect(getBotAction(state)).toEqual({ kind: 'unmortgage', index: 1 })
  expect(chooseBotAction(state)).toEqual(getBasicBotAction(state))
})
