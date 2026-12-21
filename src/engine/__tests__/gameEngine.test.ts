import { describe, expect, it } from 'vitest'
import { board, cards, JAIL_FINE, START_SALARY, STARTING_CASH, winNetWorth } from '../../data/boardData'
import {
  applyAction, placeBid, proposeTrade, passBid, actingPlayerId, beachFees, rentTable, buildHouse, buyProperty, calculateNetWorth, endTurn, initGame, mortgageProperty,
  payJailFine, rollDiceAndMove, selectTargetTile, sellHouse, unmortgageProperty, useJailCard,
} from '../gameEngine'
import type { Card, GameState, Ownership } from '../types'

const million = 1_000_000
const game = () => initGame(['An', 'Bình', 'Chi'])
const asset = (ownerId = 0, buildings = 0, mortgaged = false): Ownership => ({ ownerId, buildings, mortgaged })

function drawChance(kind: Card['kind'], state = game()) {
  const card = cards.chance.find(card => card.kind === kind)!
  state.decks.chance = [card]
  state.players[0].position = 4
  return rollDiceAndMove(state, [1, 2])
}

function jailed() {
  const state = game()
  state.players[0].position = 26
  return rollDiceAndMove(state, [1, 3])
}

function finishTurn(state: GameState) {
  if (state.turnPhase !== 'BUY') return endTurn(state)
  let next = endTurn(state)
  for (let i = 0; i < state.players.length && next.auction; i++) next = passBid(next)
  return endTurn(next)
}

function nextRound(state: GameState) {
  const second = finishTurn(state)
  const third = finishTurn(rollDiceAndMove(second, [1, 2]))
  return finishTurn(rollDiceAndMove(third, [1, 2]))
}

describe('Dữ liệu bàn cờ và khởi tạo', () => {
  it('có đúng thứ tự 40 ô, loại, giá mua, nhóm và giá xây nhà', () => {
    const expected = [
      ['Xuất Phát', 'go'],
      ['Hà Giang', 'property', 30, 'brown', 25],
      ['Khí Vận', 'community_chest'],
      ['Cao Bằng', 'property', 35, 'brown', 25],
      ['Thuế Thu Nhập', 'tax'],
      ['Biển Cát Bà', 'beach', 100],
      ['Buôn Ma Thuột', 'property', 50, 'light_blue', 25],
      ['Cơ Hội', 'chance'],
      ['Mỹ Tho', 'property', 50, 'light_blue', 25],
      ['Cần Thơ', 'property', 60, 'light_blue', 25],
      ['Thăm Tù / Ở Tù', 'jail'],
      ['Ninh Bình', 'property', 70, 'pink', 50],
      ['Vin Group', 'company', 75],
      ['Cố Đô Huế', 'property', 70, 'pink', 50],
      ['Phố Cổ Hội An', 'property', 80, 'pink', 50],
      ['Biển Mỹ Khê', 'beach', 100],
      ['Quy Nhơn', 'property', 90, 'orange', 50],
      ['Khí Vận', 'community_chest'],
      ['Sa Pa', 'property', 90, 'orange', 50],
      ['Đà Lạt', 'property', 100, 'orange', 50],
      ['Bãi Đỗ Xe Miễn Phí', 'free_parking'],
      ['Vũng Tàu', 'property', 110, 'red', 75],
      ['Cơ Hội', 'chance'],
      ['Bình Dương', 'property', 110, 'red', 75],
      ['Hải Phòng', 'property', 120, 'red', 75],
      ['Biển Nha Trang', 'beach', 100],
      ['Đà Nẵng', 'property', 130, 'yellow', 75],
      ['Thủ Đức', 'property', 130, 'yellow', 75],
      ['FPT', 'company', 75],
      ['Phú Mỹ Hưng', 'property', 140, 'yellow', 75],
      ['Vào Tù', 'go_to_jail'],
      ['Phố Cổ Hà Nội', 'property', 150, 'green', 100],
      ['Hồ Tây', 'property', 150, 'green', 100],
      ['Khí Vận', 'community_chest'],
      ['Chợ Bến Thành', 'property', 160, 'green', 100],
      ['Biển Phú Quốc', 'beach', 100],
      ['Cơ Hội', 'chance'],
      ['Hồ Hoàn Kiếm', 'property', 175, 'dark_blue', 100],
      ['Thuế Đặc Biệt', 'tax'],
      ['Phố Đi Bộ Nguyễn Huệ', 'property', 200, 'dark_blue', 100],
    ]

    expect(board.map(space => space.index)).toEqual(Array.from({ length: 40 }, (_, index) => index))
    expect(board.map(space => {
      const description: (string | number)[] = [space.name, space.type]
      if ('price' in space) description.push(space.price / million)
      if (space.type === 'property') description.push(space.color, space.houseCost / million)
      return description
    })).toEqual(expected)
    expect(board[4]).toMatchObject({ amount: 100 * million })
    expect(board[38]).toMatchObject({ amount: 50 * million })
  })

  it('có sáu mức thuê tăng dần, thế chấp 50% và bộ thẻ theo hệ 1 tỷ', () => {
    for (const space of board.filter(space => space.type === 'property')) {
      expect(space.rentTiers).toHaveLength(6)
      expect(space.rentTiers[0] / space.price).toBeCloseTo(0.1, 1)
      expect(space.rentTiers[5] / space.price).toBeGreaterThanOrEqual(5)
      expect(space.rentTiers[5] / space.price).toBeLessThanOrEqual(6)
      expect(space.rentTiers.every((rent, index, tiers) => index === 0 || rent > tiers[index - 1])).toBe(true)
      expect(space.mortgageValue).toBe(space.price / 2)
    }

    expect(cards.community_chest.length).toBeGreaterThanOrEqual(12)
    expect(cards.chance.length).toBeGreaterThanOrEqual(12)
    expect(cards.chance).toEqual(expect.arrayContaining([
      {
        kind: 'collect_from_all', amount: 20 * million,
        text: 'Mừng tân gia: Mỗi người chơi khác mừng bạn 20.000.000đ.',
      },
      {
        kind: 'pay_to_all', amount: 15 * million,
        text: 'Khao cả nhóm đi du lịch biển: Trả cho mỗi người chơi khác 15.000.000đ.',
      },
      {
        kind: 'collect_from_richest', amount: 40 * million,
        text: 'Kiểm toán tài chính: Người chơi có tiền mặt nhiều nhất (nếu không phải bạn) phải chuyển cho bạn 40.000.000đ.',
      },
      {
        kind: 'choose_destination',
        text: 'Chuyên cơ riêng: Chọn di chuyển tới bất kỳ ô nào trên bàn cờ (đi qua Xuất Phát được nhận 100.000.000đ).',
      },
      {
        kind: 'move_and_double_rent', destination: 35,
        text: 'Kỳ nghỉ vàng tại Phú Quốc: Tiến thẳng tới Biển Phú Quốc (Ô 35). Nếu đã có chủ, trả gấp đôi tiền phí du lịch!',
      },
    ]))
    const allCards = [...cards.community_chest, ...cards.chance]
    const repairCards = allCards.filter(card => card.kind === 'repairs')
    expect(repairCards.length).toBeGreaterThan(0)
    for (const card of repairCards) {
      expect(card).toMatchObject({ perHouse: 10 * million, perHotel: 30 * million })
    }
    for (const card of allCards.filter(card => card.kind === 'cash')) {
      expect(Math.abs(card.amount)).toBeGreaterThanOrEqual(10 * million)
      expect(Math.abs(card.amount)).toBeLessThanOrEqual(100 * million)
    }
  })

  it('cho 2–6 người chơi, mỗi người 1 tỷ VNĐ và tái lập được phép tung', () => {
    const names = ['An', 'Bình', 'Chi', 'Dũng', 'Em', 'Giang']
    const state = initGame(names)
    expect(state.players.map(player => [player.name, player.cash, player.position]))
      .toEqual(names.map(name => [name, 1_000_000_000, 0]))
    expect(state).toMatchObject({ properties: {}, currentPlayer: 0, turnPhase: 'ROLL', freeParkingPot: 0 })
    expect(initGame(names.slice(0, 2)).players).toHaveLength(2)
    expect(rollDiceAndMove(state)).toEqual(rollDiceAndMove(initGame(names)))
    expect(() => initGame(['An'])).toThrow(RangeError)
    expect(() => initGame([...names, 'Hà'])).toThrow(RangeError)
    expect(() => rollDiceAndMove(state, [0, 7])).toThrow(RangeError)
  })
})

describe('Di chuyển, vòng lượt và quỹ Bãi Đỗ Xe', () => {
  it.each([[37, 0], [39, 2]])('nhận 100 triệu khi đi từ %i đến %i', (from, to) => {
    const state = game()
    state.players[0].position = from
    state.decks.community_chest = []
    const next = rollDiceAndMove(state, [1, 2])
    expect(next.players[0]).toMatchObject({ position: to, cash: 1_100_000_000 })
    expect(state.players[0]).toMatchObject({ position: from, cash: STARTING_CASH })
  })

  it('giữ người chơi sau mỗi lần tung đôi và đưa vào tù ở lần thứ ba', () => {
    const state = game()
    state.decks.community_chest = []
    const first = finishTurn(rollDiceAndMove(state, [1, 1]))
    const second = finishTurn(rollDiceAndMove(first, [2, 2]))
    expect(second).toMatchObject({ currentPlayer: 0, turnPhase: 'ROLL', consecutiveDoubles: 2 })
    const third = rollDiceAndMove(second, [3, 3])
    expect(third.players[0]).toMatchObject({ position: 10, inJail: true })
    expect(third).toMatchObject({ consecutiveDoubles: 0, extraRoll: false, turnPhase: 'END' })
    expect(endTurn(third).currentPlayer).toBe(1)
  })

  it('không bỏ lượt trước khi tung và cho phép từ chối mua', () => {
    const state = game()
    expect(endTurn(state)).toBe(state)
    const landing = rollDiceAndMove(state, [1, 2])
    expect(rollDiceAndMove(landing, [2, 3])).toBe(landing)
    expect(finishTurn(landing)).toMatchObject({ currentPlayer: 1, properties: {}, turnPhase: 'ROLL' })
  })

  it('thu cả hai thuế vào quỹ rồi trả toàn bộ khi người chơi dừng ở bãi', () => {
    const state = game()
    state.players[0].position = 1
    state.players[1].position = 35
    state.players[2].position = 17

    const incomeTax = rollDiceAndMove(state, [1, 2])
    expect(incomeTax.players[0].cash).toBe(900 * million)
    expect(incomeTax.freeParkingPot).toBe(100 * million)

    const specialTax = rollDiceAndMove(endTurn(incomeTax), [1, 2])
    expect(specialTax.players[1].cash).toBe(950 * million)
    expect(specialTax.freeParkingPot).toBe(150 * million)

    const paid = rollDiceAndMove(endTurn(specialTax), [1, 2])
    expect(paid.players[2].cash).toBe(1_150 * million)
    expect(paid.freeParkingPot).toBe(0)
    expect(state.freeParkingPot).toBe(0)
  })

  it('đi qua bãi không trả quỹ và đến ô Thăm Tù không bị giam', () => {
    const state = game()
    state.freeParkingPot = 50 * million
    state.players[0].position = 19
    const passed = rollDiceAndMove(state, [1, 2])
    expect(passed.freeParkingPot).toBe(50 * million)
    expect(passed.players[0].cash).toBe(STARTING_CASH)
    state.players[0].position = 7
    expect(rollDiceAndMove(state, [1, 2]).players[0]).toMatchObject({ inJail: false, position: 10 })
  })
})

describe('Ở tù', () => {
  it('vào tù qua ô Vào Tù, nộp 100 triệu hoặc dùng thẻ rồi mới tung', () => {
    const state = jailed()
    expect(state.players[0]).toMatchObject({ position: 10, inJail: true, jailTurns: 0 })
    expect(payJailFine(state)).toBe(state)
    const turn = nextRound(state)
    expect(useJailCard(turn)).toBe(turn)
    expect(JAIL_FINE).toBe(100 * million)
    expect(payJailFine(turn).players[0]).toMatchObject({ inJail: false, cash: 900 * million })
    turn.players[0].jailCards = 1
    const freed = useJailCard(turn)
    expect(freed.players[0]).toMatchObject({ inJail: false, jailCards: 0, cash: STARTING_CASH })
    expect(rollDiceAndMove(freed, [1, 2]).players[0].position).toBe(13)
  })

  it('ra tù bằng đôi và không được tung thêm từ lần tung đó', () => {
    const next = rollDiceAndMove(nextRound(jailed()), [2, 2])
    expect(next.players[0]).toMatchObject({ position: 14, inJail: false, cash: STARTING_CASH })
    expect(next.extraRoll).toBe(false)
    expect(finishTurn(next).currentPlayer).toBe(1)
  })

  it('phải trả tiền và đi tiếp sau lần thử thứ ba', () => {
    let turn = nextRound(jailed())
    for (let attempt = 1; attempt <= 2; attempt++) {
      const failed = rollDiceAndMove(turn, [1, 2])
      expect(failed.players[0]).toMatchObject({ position: 10, inJail: true, jailTurns: attempt })
      turn = nextRound(failed)
    }
    const next = rollDiceAndMove(turn, [1, 2])
    expect(next.players[0]).toMatchObject({
      position: 13, inJail: false, jailTurns: 0, cash: STARTING_CASH - JAIL_FINE,
    })
    turn.players[0].cash = 0
    expect(payJailFine(turn)).toBe(turn)
    const bankrupt = rollDiceAndMove(turn, [1, 2])
    expect(bankrupt.players[0]).toMatchObject({ bankrupt: true, position: 10 })
  })

  it('chủ đất đang ở tù vẫn thu tiền thuê', () => {
    const state = game()
    state.properties[3] = asset(1)
    Object.assign(state.players[1], { inJail: true, position: 10 })
    const paid = rollDiceAndMove(state, [1, 2])
    const caoBang = board[3]
    if (caoBang.type !== 'property') throw new Error('Thiếu ô Cao Bằng.')
    expect(paid.players[0].cash).toBe(STARTING_CASH - caoBang.rentTiers[0])
    expect(paid.players[1]).toMatchObject({ inJail: true, cash: STARTING_CASH + caoBang.rentTiers[0] })
  })
})

describe('Mua, thuê và quản lý tài sản', () => {
  it.each([[3, 0, 35], [5, 2, 100], [12, 9, 75]])('mua tài sản %i khi đến đúng ô và có đủ tiền', (destination, from, price) => {
    const state = game()
    state.players[0].position = from
    const landing = rollDiceAndMove(state, [1, 2])
    expect(landing.turnPhase).toBe('BUY')

    const purchased = buyProperty(landing)
    expect(purchased.properties[destination]).toEqual(asset())
    expect(purchased.players[0].cash).toBe(STARTING_CASH - price * million)
    expect(purchased.turnPhase).toBe('END')
    expect(buyProperty(purchased)).toBe(purchased)
    landing.players[0].cash = price * million - 1
    expect(buyProperty(landing)).toBe(landing)
  })

  it('nhân 1,5 tiền thuê chỉ khi đủ bộ màu và cả nhóm đều chưa xây', () => {
    const state = game()
    const caoBang = board[3]
    if (caoBang.type !== 'property') throw new Error('Thiếu ô Cao Bằng.')
    const [base, , , , , hotel] = caoBang.rentTiers
    const cases: [GameState['properties'], number][] = [
      [{ 3: asset(1) }, base],
      [{ 1: asset(0), 3: asset(1) }, base],
      [{ 1: asset(1), 3: asset(1) }, base * 1.5],
      [{ 1: asset(1, 1), 3: asset(1) }, base],
      [{ 1: asset(1, 4), 3: asset(1, 5) }, hotel],
      [{ 3: asset(1, 0, true) }, 0],
      [{ 3: asset() }, 0],
    ]

    for (const [ownership, rent] of cases) {
      state.properties = ownership
      const next = rollDiceAndMove(state, [1, 2])
      expect(next.players[0].cash).toBe(STARTING_CASH - rent)
      expect(next.players[1].cash).toBe(STARTING_CASH + rent)
    }
  })

  it.each([
    [[5], 15],
    [[5, 15], 30],
    [[5, 15, 25], 60],
    [[5, 15, 25, 35], 120],
  ] as const)('thu phí du lịch theo số biển sở hữu %j', (owned, rent) => {
    const state = game()
    state.players[0].position = 2
    state.properties = Object.fromEntries(owned.map(index => [index, asset(1)]))
    const next = rollDiceAndMove(state, [1, 2])
    expect(next.players[0].cash).toBe(STARTING_CASH - rent * million)
    expect(next.players[1].cash).toBe(STARTING_CASH + rent * million)
  })

  it.each([[false, 6], [true, 15]])('thu tiền thuê công ty theo tổng xúc xắc (có cả hai: %s)', (both, rent) => {
    const state = game()
    state.players[0].position = 9
    state.properties = { 12: asset(1), ...(both && { 28: asset(1) }) }
    const next = rollDiceAndMove(state, [1, 2])
    expect(next.players[0].cash).toBe(STARTING_CASH - rent * million)
    expect(next.players[1].cash).toBe(STARTING_CASH + rent * million)
  })

  it('xây ngay trên ô vừa mua và không xây trên đất biển hay công ty', () => {
    const state = buyProperty(rollDiceAndMove(game(), [1, 2]))
    state.properties[5] = asset()
    state.properties[12] = asset()
    state.properties[1] = asset(1, 5)

    const developed = buildHouse(state, 3)
    expect(developed.properties[3]?.buildings).toBe(1)
    expect(developed.players[0].cash).toBe(940 * million)
    expect(buildHouse(developed, 5)).toBe(developed)
    expect(buildHouse(developed, 12)).toBe(developed)
  })

  it('xây và bán đồng đều trên những ô cùng nhóm mình sở hữu', () => {
    const state = game()
    state.properties = { 6: asset(), 8: asset(), 9: asset(1) }
    let developed = buildHouse(state, 6)
    expect(buildHouse(developed, 6)).toBe(developed)
    expect(sellHouse(developed, 8)).toBe(developed)
    expect(mortgageProperty(developed, 6)).toBe(developed)
    for (let count = 1; count <= 4; count++) {
      developed = buildHouse(buildHouse(developed, 8), 6)
    }
    expect(developed.properties[6]?.buildings).toBe(5)
    expect(developed.properties[8]?.buildings).toBe(4)
    expect(buildHouse(developed, 6)).toBe(developed)
    expect(sellHouse(developed, 8)).toBe(developed)
    const sold = sellHouse(developed, 6)
    expect(sold.properties[6]?.buildings).toBe(4)
    expect(sold.players[0].cash).toBe(STARTING_CASH - 9 * 25 * million + 12_500_000)
  })

  it('cho phép ô mới mua bắt kịp các công trình đã xây khi còn sở hữu ô lẻ', () => {
    const state = game()
    state.properties = { 1: asset(0, 4), 3: asset() }
    const caughtUp = buildHouse(state, 3)
    expect(caughtUp.properties[3]?.buildings).toBe(1)
    expect(buildHouse(caughtUp, 1)).toBe(caughtUp)
  })

  it('thế chấp 50%, chuộc 110% và không xây trên ô đã thế chấp', () => {
    const state = game()
    state.properties = { 1: asset() }
    const mortgaged = mortgageProperty(state, 1)
    expect(mortgaged.players[0].cash).toBe(STARTING_CASH + 15 * million)
    expect(mortgaged.properties[1]?.mortgaged).toBe(true)
    expect(mortgageProperty(mortgaged, 1)).toBe(mortgaged)
    expect(buildHouse(mortgaged, 1)).toBe(mortgaged)
    const redeemed = unmortgageProperty(mortgaged, 1)
    expect(redeemed.properties[1]?.mortgaged).toBe(false)
    expect(redeemed.players[0].cash).toBe(STARTING_CASH - 1_500_000)
    mortgaged.players[0].cash = 16_499_999
    expect(unmortgageProperty(mortgaged, 1)).toBe(mortgaged)
    expect(mortgageProperty(state, 5)).toBe(state)
  })
})

describe('Thẻ cơ bản, quỹ và tương tác giữa người chơi', () => {
  it('rút theo thứ tự, xử lý lùi về ô thuế và giữ nhật ký theo lượt', () => {
    const state = game()
    state.players[0].position = 4
    state.decks.chance = [
      { kind: 'back', spaces: 3, text: 'Lùi' },
      { kind: 'jailCard', text: 'Thẻ ra tù' },
    ]
    const taxed = rollDiceAndMove(state, [1, 2])
    expect(taxed.players[0]).toMatchObject({ position: 4, cash: 900 * million })
    expect(taxed.freeParkingPot).toBe(100 * million)
    expect(taxed.decks.chance.map(card => card.kind)).toEqual(['jailCard', 'back'])
    expect(taxed.lastCard).toEqual({ deck: 'chance', card: state.decks.chance[0] })
    expect(taxed.events).toEqual(expect.arrayContaining([
      'An rút thẻ Cơ Hội · Lùi',
      'An đến ô Thuế Thu Nhập.',
      expect.stringContaining('tiền thuế'),
    ]))
    expect(state.lastCard).toBeNull()
    expect(state.events).toEqual(['Ván mới bắt đầu. Đến lượt An.'])
    const next = endTurn(taxed)
    expect(next.lastCard).toBeNull()
    expect(next.events.at(-1)).toBe('Đến lượt Bình.')
    next.players[1].position = 4
    expect(rollDiceAndMove(next, [1, 2]).players[1].jailCards).toBe(1)
  })

  it('xử lý thẻ tiến, thưởng, phạt, sửa chữa và vào tù', () => {
    const state = game()
    state.properties = { 1: asset(0, 5), 3: asset(0, 4) }
    for (const [card, player, pot] of [
      [{ kind: 'move', destination: 0 }, { position: 0, cash: STARTING_CASH + START_SALARY }, 0],
      [{ kind: 'cash', amount: -25 * million }, { cash: STARTING_CASH - 25 * million }, 25 * million],
      [{ kind: 'cash', amount: 50 * million }, { cash: STARTING_CASH + 50 * million }, 0],
      [{ kind: 'repairs', perHouse: 10 * million, perHotel: 30 * million }, { cash: STARTING_CASH - 70 * million }, 70 * million],
      [{ kind: 'jail' }, { inJail: true, position: 10 }, 0],
    ] as const) {
      state.decks.community_chest = [{ ...card, text: 'Thẻ thử' }]
      const next = rollDiceAndMove(state, [1, 1])
      expect(next.players[0]).toMatchObject(player)
      expect(next.freeParkingPot).toBe(pot)
      expect(next.lastCard).toEqual({ deck: 'community_chest', card: state.decks.community_chest[0] })
    }
  })

  it('Mừng tân gia nhận 20 triệu từ mỗi người còn chơi, kể cả người đang ở tù', () => {
    const state = initGame(['An', 'Bình', 'Chi', 'Dũng'])
    Object.assign(state.players[1], { inJail: true, position: 10 })
    state.players[3].bankrupt = true
    const next = drawChance('collect_from_all', state)
    expect(next.players.map(player => player.cash)).toEqual([1_040, 980, 980, 1_000].map(value => value * million))
    expect(next.players[1].inJail).toBe(true)
    expect(next.freeParkingPot).toBe(0)
  })

  it('Khao cả nhóm trả 15 triệu cho mỗi người còn chơi', () => {
    const state = initGame(['An', 'Bình', 'Chi', 'Dũng'])
    state.players[3].bankrupt = true
    const next = drawChance('pay_to_all', state)
    expect(next.players.map(player => player.cash)).toEqual([970, 1_015, 1_015, 1_000].map(value => value * million))
    expect(next.freeParkingPot).toBe(0)
  })

  it('chia tiền còn lại cho những người nhận khi lá Khao cả nhóm làm người rút phá sản', () => {
    const state = game()
    state.players[0].cash = 5 * million
    const next = drawChance('pay_to_all', state)
    expect(next.players[0]).toMatchObject({ cash: 0, bankrupt: true })
    expect(next.players.slice(1).map(player => player.cash)).toEqual([1_002_500_000, 1_002_500_000])
    expect(next.turnPhase).toBe('END')
    expect(endTurn(next).currentPlayer).toBe(1)
  })

  it('Kiểm toán tài chính thu 40 triệu từ người giàu nhất theo tiền mặt', () => {
    const state = game()
    state.players[1].cash = 1_050 * million
    state.players[2].cash = 1_100 * million
    state.properties[39] = asset(1, 5)
    const next = drawChance('collect_from_richest', state)
    expect(next.players.map(player => player.cash)).toEqual([1_040, 1_050, 1_060].map(value => value * million))
    state.players[0].cash = 1_200 * million
    expect(drawChance('collect_from_richest', state).players.map(player => player.cash))
      .toEqual(state.players.map(player => player.cash))
  })

  it('Chuyên cơ riêng bỏ qua ô đang đứng và vẫn cho chọn ô khác', () => {
    const state = drawChance('choose_destination')
    const before = structuredClone(state)
    const position = state.players[state.currentPlayer].position

    expect(selectTargetTile(state, position)).toBe(state)
    expect(state).toEqual(before)

    const landed = selectTargetTile(state, 5)
    expect(landed.players[0]).toMatchObject({ position: 5, cash: STARTING_CASH + START_SALARY })
    expect(landed.turnPhase).toBe('BUY')
  })

  it('Chuyên cơ riêng chờ chọn ô rồi xử lý đích qua Xuất Phát', () => {
    const state = drawChance('choose_destination')
    expect(state.turnPhase).toBe('AWAITING_TILE_SELECTION')
    expect(state.players[0].position).toBe(7)
    expect(endTurn(state)).toBe(state)
    expect(rollDiceAndMove(state, [1, 2])).toBe(state)
    expect(selectTargetTile(state, -1)).toBe(state)
    expect(selectTargetTile(state, 40)).toBe(state)
    expect(selectTargetTile(state, 4.5)).toBe(state)
    expect(selectTargetTile(game(), 4)).toMatchObject({ turnPhase: 'ROLL', currentPlayer: 0 })

    const taxed = selectTargetTile(state, 4)
    expect(taxed.players[0]).toMatchObject({ position: 4, cash: STARTING_CASH })
    expect(taxed.freeParkingPot).toBe(100 * million)
    expect(taxed.turnPhase).toBe('END')
    const property = selectTargetTile(state, 39)
    expect(property.players[0]).toMatchObject({ position: 39, cash: STARTING_CASH })
    expect(property.turnPhase).toBe('BUY')
    expect(state.turnPhase).toBe('AWAITING_TILE_SELECTION')
  })

  it('Chuyên cơ riêng xử lý quỹ ở Bãi Đỗ Xe và dùng xúc xắc gốc nếu đến công ty', () => {
    const state = game()
    state.freeParkingPot = 80 * million
    state.properties = { 12: asset(1), 28: asset(1) }
    const choosing = drawChance('choose_destination', state)
    const parking = selectTargetTile(choosing, 20)
    expect(parking.players[0]).toMatchObject({ position: 20, cash: 1_080 * million })
    expect(parking.freeParkingPot).toBe(0)
    const company = selectTargetTile(choosing, 12)
    expect(company.players[0].cash).toBe(985 * million)
    expect(company.players[1].cash).toBe(1_015 * million)
  })

  it('Kỳ nghỉ vàng chuyển đến Phú Quốc và thu gấp đôi phí nếu đã có chủ', () => {
    const state = game()
    state.properties = { 5: asset(1), 35: asset(1) }
    const rented = drawChance('move_and_double_rent', state)
    expect(rented.players[0]).toMatchObject({ position: 35, cash: 940 * million })
    expect(rented.players[1].cash).toBe(1_060 * million)
    expect(rented.freeParkingPot).toBe(0)

    const available = drawChance('move_and_double_rent')
    expect(available.players[0]).toMatchObject({ position: 35, cash: STARTING_CASH })
    expect(available.turnPhase).toBe('BUY')
  })
})

describe('Phá sản, tổng tài sản và điều kiện thắng', () => {
  it('bán nhà rồi thế chấp để trả nợ nếu đủ tài sản', () => {
    const state = game()
    state.players[0].position = 1
    state.players[0].cash = 80 * million
    state.properties = { 1: asset(0, 1), 3: asset() }
    const next = rollDiceAndMove(state, [1, 2])
    expect(next.players[0]).toMatchObject({ cash: 7_500_000, bankrupt: false })
    expect(next.properties[1]).toEqual(asset(0, 0, true))
    expect(next.freeParkingPot).toBe(100 * million)
  })

  it('chỉ cộng phần thuế thực thu và trả tài sản cho ngân hàng khi phá sản', () => {
    const state = game()
    state.players[0].position = 1
    state.players[0].cash = 0
    state.properties[1] = asset()
    const next = rollDiceAndMove(state, [1, 2])
    expect(next.players[0]).toMatchObject({ cash: 0, bankrupt: true })
    expect(next.properties[1]).toBeUndefined()
    expect(next.freeParkingPot).toBe(15 * million)
    expect(nextRound(next).currentPlayer).toBe(1)
  })

  it('chuyển tài sản, tiền còn lại và thẻ cho chủ nợ rồi xác định người sống sót', () => {
    const state = initGame(['An', 'Bình'])
    state.players[0].position = 2
    state.players[0].cash = 5 * million
    state.players[0].jailCards = 1
    state.properties = { 5: asset(1), 15: asset(1), 1: asset() }
    const finished = rollDiceAndMove(state, [1, 2])
    expect(finished.players[0]).toMatchObject({ bankrupt: true, cash: 0, jailCards: 0 })
    expect(finished.players[1]).toMatchObject({ cash: 1_020 * million, jailCards: 1 })
    expect(finished.properties[1]).toEqual(asset(1, 0, true))
    expect(finished).toMatchObject({ turnPhase: 'FINISHED', winnerId: 1 })
    expect(endTurn(finished)).toBe(finished)
  })

  it('tổng tài sản cộng tiền, giá mua tài sản chưa thế chấp và vốn đã xây dựng', () => {
    const state = game()
    state.players[0].cash = 1_500 * million
    state.properties = { 1: asset(0, 5), 3: asset(0, 0, true), 5: asset(), 12: asset(), 39: asset(1, 3) }

    // Một khách sạn là năm cấp đầu tư ở ô Hà Giang, mỗi cấp 25 triệu.
    expect(calculateNetWorth(state, 0)).toBe(1_830 * million)
    expect(calculateNetWorth(state, 1)).toBe(1_500 * million)
  })

  it('kết thúc ngay khi thu nhập đưa tổng tài sản đến đúng mốc 2,2 tỷ của ván ba người', () => {
    const state = game()
    state.players[0].cash = 2_070 * million
    state.players[0].position = 37
    state.properties[1] = asset()
    const finished = rollDiceAndMove(state, [1, 2])
    expect(calculateNetWorth(finished, 0)).toBe(2_200 * million)
    expect(finished).toMatchObject({ turnPhase: 'FINISHED', winnerId: 0 })
    expect(finished.players.filter(player => !player.bankrupt)).toHaveLength(3)
    expect(rollDiceAndMove(finished, [1, 2])).toBe(finished)
  })

  it('chốt người thắng khi lương Xuất Phát chạm mốc trước hiệu ứng của ô đến', () => {
    const state = game()
    state.players[0].cash = 2_100 * million
    state.players[0].position = 38

    const finished = rollDiceAndMove(state, [2, 4])
    expect(finished.players[0]).toMatchObject({ cash: 2_200 * million, position: 4 })
    expect(finished).toMatchObject({ turnPhase: 'FINISHED', winnerId: 0, freeParkingPot: 0 })
  })

  it('chủ đất ngoài lượt có thể thắng ngay sau khi nhận tiền thuê', () => {
    const state = game()
    state.players[0].position = 2
    state.players[1].cash = 2_085 * million
    Object.assign(state.players[1], { inJail: true, position: 10 })
    state.properties[5] = asset(1)
    const finished = rollDiceAndMove(state, [1, 2])
    expect(calculateNetWorth(finished, 1)).toBe(2_200 * million)
    expect(finished).toMatchObject({ turnPhase: 'FINISHED', winnerId: 1 })
  })
})

describe('Mốc thắng theo số người chơi', () => {
  it('là 1,8 tỷ khi chơi 2 người, 2,2 tỷ khi chơi 3 người và 2,5 tỷ từ 4 người trở lên', () => {
    expect([2, 3, 4, 5, 6].map(winNetWorth)).toEqual([1_800, 2_200, 2_500, 2_500, 2_500].map(value => value * million))
  })

  it('ván hai người kết thúc khi tổng tài sản chạm 1,8 tỷ', () => {
    const state = initGame(['An', 'Bình'])
    state.players[0].cash = 1_670 * million
    state.players[0].position = 37
    state.properties[1] = asset()
    const finished = rollDiceAndMove(state, [1, 2])
    expect(calculateNetWorth(finished, 0)).toBe(1_800 * million)
    expect(finished).toMatchObject({ turnPhase: 'FINISHED', winnerId: 0 })
  })

  it('ván bốn người chưa kết thúc ở 2,2 tỷ', () => {
    const state = initGame(['An', 'Bình', 'Chi', 'Dũng'])
    state.players[0].cash = 2_070 * million
    state.players[0].position = 37
    state.properties[1] = asset()
    const next = rollDiceAndMove(state, [1, 2])
    expect(calculateNetWorth(next, 0)).toBe(2_200 * million)
    expect(next.winnerId).toBeNull()
  })
})

describe('Đếm vòng', () => {
  it('bắt đầu ở vòng 1 và sang vòng mới khi lượt quay lại người đầu tiên', () => {
    const start = rollDiceAndMove(game(), [1, 2])
    expect(start.round).toBe(1)
    const second = finishTurn(start)
    expect(second.round).toBe(1)
    expect(nextRound(start)).toMatchObject({ currentPlayer: 0, round: 2 })
  })

  it('không tăng vòng khi được tung thêm vì ra đôi', () => {
    const doubled = rollDiceAndMove(game(), [2, 2])
    const again = finishTurn(doubled)
    expect(again).toMatchObject({ currentPlayer: 0, round: 1 })
  })

  it('vẫn tăng vòng khi người đầu tiên đã phá sản', () => {
    const state = rollDiceAndMove(game(), [1, 2])
    state.players[0].bankrupt = true
    state.currentPlayer = 2
    state.turnPhase = 'END'
    expect(endTurn(state)).toMatchObject({ currentPlayer: 1, round: 2 })
  })
})

describe('Lịch sử tổng tài sản theo vòng', () => {
  it('ghi vốn ban đầu, rồi tổng tài sản của mọi người mỗi khi hết một vòng', () => {
    const start = game()
    expect(start.worthHistory).toEqual([[STARTING_CASH, STARTING_CASH, STARTING_CASH]])
    const bought = buyProperty(rollDiceAndMove(start, [1, 2]))
    const firstTurn = finishTurn(bought)
    expect(firstTurn.worthHistory).toHaveLength(1)
    const round2 = nextRound(bought)
    expect(round2.round).toBe(2)
    expect(round2.worthHistory).toHaveLength(2)
    expect(round2.worthHistory[1]).toEqual(round2.players.map(player => calculateNetWorth(round2, player.id)))
  })

  it('ghi thêm mốc cuối khi ván kết thúc giữa vòng', () => {
    const state = initGame(['An', 'Bình'])
    state.players[0].cash = 1_670 * million
    state.players[0].position = 37
    state.properties[1] = asset()
    const finished = rollDiceAndMove(state, [1, 2])
    expect(finished.worthHistory).toEqual([[STARTING_CASH, STARTING_CASH], [1_800 * million, STARTING_CASH]])

    const timed = applyAction(initGame(['An', 'Bình'], 1, [], { timeLimitMinutes: 20 }), { kind: 'timeUp' })
    expect(timed.worthHistory).toEqual([[STARTING_CASH, STARTING_CASH], [STARTING_CASH, STARTING_CASH]])
  })
})

describe('Thời lượng ván', () => {
  it('mặc định không giới hạn và lưu số phút đã chọn', () => {
    expect(game().timeLimitMinutes).toBeNull()
    expect(initGame(['An', 'Bình'], 1, [], { timeLimitMinutes: 30 }).timeLimitMinutes).toBe(30)
  })

  it.each([0, -5, 1.5, Number.NaN])('từ chối thời lượng không hợp lệ %s', minutes => {
    expect(() => initGame(['An', 'Bình'], 1, [], { timeLimitMinutes: minutes })).toThrow(RangeError)
  })

  it('hết giờ thì người có tổng tài sản cao nhất thắng, kể cả khi ít tiền mặt hơn', () => {
    const state = initGame(['An', 'Bình', 'Chi'], 1, [], { timeLimitMinutes: 20 })
    state.players[1].cash = 900 * million
    state.properties[39] = asset(1, 2)
    state.players[2].cash = 1_100 * million
    const finished = applyAction(state, { kind: 'timeUp' })
    expect(finished).toMatchObject({ turnPhase: 'FINISHED', winnerId: 1, extraRoll: false })
    expect(finished.effects).toContainEqual({ type: 'win', playerId: 1 })
    expect(finished.events.slice(-2)).toEqual(['Hết giờ. Bình có tổng tài sản cao nhất: 1.300.000.000đ.', 'Bình thắng ván chơi!'])
    expect(state.turnPhase).toBe('ROLL')
  })

  it('khi bằng tổng tài sản thì người ngồi trước thắng và bỏ qua người đã phá sản', () => {
    const state = initGame(['An', 'Bình', 'Chi'], 1, [], { timeLimitMinutes: 20 })
    state.players[0].bankrupt = true
    state.players[0].cash = 0
    state.currentPlayer = 1
    expect(applyAction(state, { kind: 'timeUp' }).winnerId).toBe(1)
  })

  it('hết giờ giữa phiên đấu giá hoặc giao dịch thì hủy chúng', () => {
    const state = initGame(['An', 'Bình', 'Chi'], 1, [], { timeLimitMinutes: 20 })
    const auction = placeBid(endTurn(rollDiceAndMove(state, [1, 2])), 10 * million)
    expect(auction.auction).not.toBeNull()
    expect(applyAction(auction, { kind: 'timeUp' })).toMatchObject({ turnPhase: 'FINISHED', auction: null })

    const owned = structuredClone(state)
    owned.properties[1] = asset(0)
    const offered = proposeTrade(owned, {
      fromId: 0, toId: 1, give: { properties: [1], cash: 0, jailCards: 0 }, take: { properties: [], cash: 10 * million, jailCards: 0 },
    })
    expect(offered.trade).not.toBeNull()
    expect(applyAction(offered, { kind: 'timeUp' })).toMatchObject({ turnPhase: 'FINISHED', trade: null })
  })

  it('bỏ qua khi ván không giới hạn thời gian hoặc đã kết thúc', () => {
    const unlimited = game()
    expect(applyAction(unlimited, { kind: 'timeUp' })).toBe(unlimited)
    const finished = applyAction(initGame(['An', 'Bình'], 1, [], { timeLimitMinutes: 20 }), { kind: 'timeUp' })
    expect(applyAction(finished, { kind: 'timeUp' })).toBe(finished)
  })
})

describe('rentTable', () => {
  it('hiển thị sáu mức thuê và chi phí của Hà Giang', () => {
    const table = rentTable(board[1])!
    expect(table.rows).toHaveLength(6)
    expect(table.rows[0]).toEqual({ label: 'Đất trống', amount: 3_000_000 })
    expect(table.rows[5]).toEqual({ label: 'Khách sạn', amount: 165_000_000 })
    expect(table.houseCost).toBe(25_000_000)
    expect(table.mortgageValue).toBe(15_000_000)
    expect(table.activeIndex).toBe(-1)
  })

  it('dùng bốn mức beachFees và chỉ đếm bãi biển cùng chủ', () => {
    const state = game()
    state.properties[5] = asset()
    state.properties[15] = asset(1)
    state.properties[25] = asset()
    const table = rentTable(board[5], state)!
    expect(table.rows).toHaveLength(4)
    expect(table.rows.map(row => row.amount)).toEqual(beachFees)
    expect(table.activeIndex).toBe(1)
  })

  it('chọn dòng theo số nhà và số công ty của chủ sở hữu', () => {
    const state = game()
    state.properties[1] = asset(1, 3)
    state.properties[12] = asset(1)
    state.properties[28] = asset(1)
    expect(rentTable(board[1], state)?.activeIndex).toBe(3)
    const company = rentTable(board[12], state)!
    expect(company.rows.map(row => row.amount)).toEqual([2_000_000, 5_000_000])
    expect(company.activeIndex).toBe(1)
    expect(rentTable(board[0])).toBeNull()
  })
})

describe('actingPlayerId', () => {
  it.each(['ROLL', 'BUY', 'END'] as const)('trả về người tới lượt ở pha %s', turnPhase => {
    const state = game()
    state.currentPlayer = 1
    state.turnPhase = turnPhase
    expect(actingPlayerId(state)).toBe(state.currentPlayer)
  })
})

describe('Dữ liệu mô hình bàn cờ 3D', () => {
  const lands = board.filter(space => space.type === 'property')

  it('gán đúng miền cho cả 22 ô đất', () => {
    expect(lands).toHaveLength(22)
    const indices = (region: string) => lands.filter(land => land.region === region).map(land => land.index)
    expect(indices('bac')).toEqual([1, 3, 11, 18, 24, 31, 32, 37])
    expect(indices('trung')).toEqual([6, 13, 14, 16, 19, 26])
    expect(indices('nam')).toEqual([21, 23, 27, 29, 34, 39])
    expect(indices('tnb')).toEqual([8, 9])
  })

  it('chỉ có năm công trình đặc trưng và đúng vị trí', () => {
    expect(lands.filter(land => land.landmark !== undefined).map(land => [land.index, land.landmark]))
      .toEqual([[13, 'hue'], [14, 'hoian'], [34, 'benthanh'], [37, 'hoankiem'], [39, 'nguyenhue']])
  })
})
