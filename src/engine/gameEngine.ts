import { board, cards, JAIL_FINE, JAIL_POSITION, START_SALARY, STARTING_CASH, WIN_NET_WORTH } from '../data/boardData'
import type { Deck, Dice, GameState, Land, Player, PlayerKind, Property } from './types'

const properties = board.filter((space): space is Property => 'price' in space)
const lands = properties.filter((space): space is Land => space.type === 'property')
const currency = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })
const deckNames: Record<Deck, string> = { chance: 'Cơ Hội', community_chest: 'Khí Vận' }
const eventLimit = 50

function record(state: GameState, message: string) {
  state.events.push(message)
  if (state.events.length > eventLimit) state.events.shift()
}

function nextRandom(state: GameState): number {
  state.randomSeed = (Math.imul(1664525, state.randomSeed) + 1013904223) >>> 0
  return state.randomSeed / 2 ** 32
}

export function initGame(
  names: readonly string[], seed = 1, playerKinds: readonly PlayerKind[] = [],
): GameState {
  if (names.length < 2 || names.length > 6) throw new RangeError('Cần từ hai đến sáu người chơi.')

  const state: GameState = {
    players: names.map((name, id) => ({
      id, name, kind: playerKinds[id] ?? 'human', cash: STARTING_CASH, position: 0, inJail: false,
      jailTurns: 0, jailCards: 0, bankrupt: false,
    })),
    properties: {}, currentPlayer: 0, turnPhase: 'ROLL', extraRoll: false, freeParkingPot: 0,
    consecutiveDoubles: 0, lastDice: null, lastCard: null, winnerId: null, randomSeed: seed >>> 0,
    events: [`Ván mới bắt đầu. Đến lượt ${names[0]}.`],
    decks: {
      community_chest: cards.community_chest.map(card => ({ ...card })),
      chance: cards.chance.map(card => ({ ...card })),
    },
  }

  for (const deck of Object.values(state.decks)) {
    for (let index = deck.length - 1; index > 0; index--) {
      const swap = Math.floor(nextRandom(state) * (index + 1))
      const card = deck[index]
      deck[index] = deck[swap]
      deck[swap] = card
    }
  }
  return state
}

function current(state: GameState) {
  return state.players[state.currentPlayer]
}

function group(land: Land) {
  return lands.filter(space => space.color === land.color)
}

function ownedGroup(state: GameState, land: Land, ownerId: number) {
  return group(land).flatMap(peer => {
    const asset = state.properties[peer.index]
    return asset?.ownerId === ownerId ? [asset] : []
  })
}

function canSellBuilding(state: GameState, land: Land, ownerId: number, buildings: number) {
  return buildings > 0 && ownedGroup(state, land, ownerId).every(asset => asset.buildings <= buildings)
}

export function calculateNetWorth(state: GameState, playerId: number): number {
  return properties.reduce((total, space) => {
    const asset = state.properties[space.index]
    if (asset?.ownerId !== playerId) return total
    const landValue = asset.mortgaged ? 0 : space.price
    const constructionValue = space.type === 'property' ? space.houseCost * asset.buildings : 0
    return total + landValue + constructionValue
  }, state.players[playerId].cash)
}

function finishIfWon(state: GameState): boolean {
  if (state.turnPhase === 'FINISHED') return true
  const survivors = state.players.filter(player => !player.bankrupt)
  const winner = survivors.length === 1 ? survivors[0] : survivors.find(player => (
    calculateNetWorth(state, player.id) >= WIN_NET_WORTH
  ))
  if (!winner) return false

  state.winnerId = winner.id
  state.turnPhase = 'FINISHED'
  state.extraRoll = false
  record(state, `${winner.name} thắng ván chơi!`)
  return true
}

function clearJail(player: Player) {
  player.inJail = false
  player.jailTurns = 0
}

function sendToJail(state: GameState) {
  const player = current(state)
  player.position = JAIL_POSITION
  player.inJail = true
  player.jailTurns = 0
  state.consecutiveDoubles = 0
  state.extraRoll = false
  state.turnPhase = 'END'
  record(state, `${player.name} vào tù.`)
}

// Trang trải khoản bắt buộc bằng tiền mặt, bán công trình rồi thế chấp nếu cần.
function charge(
  state: GameState,
  player: Player,
  amount: number,
  reason: string,
  destination: 'bank' | 'pot' | readonly Player[],
) {
  const owned = properties.filter(space => state.properties[space.index]?.ownerId === player.id)
  while (player.cash < amount) {
    const land = owned.find((space): space is Land => space.type === 'property'
      && canSellBuilding(state, space, player.id, state.properties[space.index]!.buildings))
    if (!land) break
    const ownership = state.properties[land.index]!
    const building = ownership.buildings === 5 ? 'khách sạn' : 'nhà'
    ownership.buildings--
    player.cash += land.houseCost / 2
    record(state, `${player.name} bán ${building} ở ${land.name} để trả nợ.`)
  }
  for (const space of owned) {
    if (player.cash >= amount) break
    const ownership = state.properties[space.index]!
    if (ownership.mortgaged || (space.type === 'property'
      && ownedGroup(state, space, player.id).some(peer => peer.buildings > 0))) continue
    ownership.mortgaged = true
    player.cash += space.mortgageValue
    record(state, `${player.name} thế chấp ${space.name} để trả nợ.`)
  }

  const paid = Math.min(amount, player.cash)
  player.cash -= paid
  if (destination === 'pot') {
    state.freeParkingPot += paid
  } else if (destination !== 'bank') {
    const share = Math.floor(paid / destination.length)
    const remainder = paid % destination.length
    destination.forEach((recipient, index) => {
      recipient.cash += share + (index < remainder ? 1 : 0)
    })
  }
  if (amount > 0) {
    const payment = paid < amount
      ? `${currency.format(paid)} trên ${currency.format(amount)}`
      : currency.format(paid)
    record(state, `${player.name} trả ${payment} ${reason}.`)
  }
  if (paid < amount) {
    player.bankrupt = true
    clearJail(player)
    record(state, `${player.name} phá sản.`)
    const creditor = typeof destination !== 'string' && destination.length === 1 ? destination[0] : undefined
    if (creditor) creditor.jailCards += player.jailCards
    player.jailCards = 0
    for (const space of owned) {
      if (creditor) state.properties[space.index]!.ownerId = creditor.id
      else delete state.properties[space.index]
    }
    if (player.id === state.currentPlayer) {
      state.extraRoll = false
      state.consecutiveDoubles = 0
      state.turnPhase = 'END'
    }
  }
  finishIfWon(state)
}

const beachFees = [15_000_000, 30_000_000, 60_000_000, 120_000_000]

function propertyRent(state: GameState, property: Property, diceTotal: number) {
  const ownership = state.properties[property.index]!
  if (property.type === 'property') {
    const emptySet = group(property).every(space => {
      const peer = state.properties[space.index]
      return peer?.ownerId === ownership.ownerId && peer.buildings === 0
    })
    return property.rentTiers[ownership.buildings] * (emptySet ? 1.5 : 1)
  }

  const count = properties.filter(space => space.type === property.type
    && state.properties[space.index]?.ownerId === ownership.ownerId).length
  if (property.type === 'beach') return beachFees[count - 1]
  return diceTotal * (count === 2 ? 5_000_000 : 2_000_000)
}

function move(state: GameState, steps: number) {
  const player = current(state)
  const destination = player.position + steps
  player.position = (destination % board.length + board.length) % board.length
  if (destination >= board.length || player.position === 0) {
    player.cash += START_SALARY
    record(state, `${player.name} nhận ${currency.format(START_SALARY)} qua Xuất Phát.`)
  }
  record(state, `${player.name} đến ô ${board[player.position].name}.`)
  finishIfWon(state)
}

function advanceTo(state: GameState, destination: number, diceTotal: number, rentMultiplier = 1) {
  const steps = destination - current(state).position
  move(state, steps > 0 ? steps : steps + board.length)
  resolveLanding(state, diceTotal, rentMultiplier)
}

function drawCard(state: GameState, deck: Deck, diceTotal: number) {
  const card = state.decks[deck].shift()
  if (!card) return
  state.decks[deck].push(card)
  state.lastCard = { deck, card }
  const player = current(state)
  record(state, `${player.name} rút thẻ ${deckNames[deck]} · ${card.text}`)
  switch (card.kind) {
    case 'cash':
      if (card.amount >= 0) {
        player.cash += card.amount
        record(state, `${player.name} nhận ${currency.format(card.amount)}.`)
        finishIfWon(state)
      } else {
        charge(state, player, -card.amount, 'theo thẻ vào quỹ Bãi Đỗ Xe', 'pot')
      }
      break
    case 'move':
      advanceTo(state, card.destination, diceTotal)
      break
    case 'back':
      move(state, -card.spaces)
      resolveLanding(state, diceTotal)
      break
    case 'jail':
      sendToJail(state)
      break
    case 'jailCard':
      player.jailCards++
      break
    case 'repairs': {
      const fee = Object.values(state.properties).reduce((total, property) => {
        if (!property || property.ownerId !== player.id) return total
        return total + (property.buildings === 5 ? card.perHotel : property.buildings * card.perHouse)
      }, 0)
      charge(state, player, fee, 'phí bảo trì vào quỹ Bãi Đỗ Xe', 'pot')
      break
    }
    case 'collect_from_all':
      for (const other of state.players) {
        if (other.id === player.id || other.bankrupt) continue
        charge(state, other, card.amount, `cho ${player.name} theo thẻ`, [player])
        if (state.turnPhase === 'FINISHED') break
      }
      break
    case 'pay_to_all': {
      const recipients = state.players.filter(other => other.id !== player.id && !other.bankrupt)
      if (recipients.length > 0) {
        charge(state, player, card.amount * recipients.length, 'cho những người chơi khác theo thẻ', recipients)
      }
      break
    }
    case 'collect_from_richest': {
      const richest = state.players.reduce((leader, other) => (
        !other.bankrupt && other.cash > leader.cash ? other : leader
      ), player)
      if (richest !== player) {
        charge(state, richest, card.amount, `cho ${player.name} theo thẻ`, [player])
      }
      break
    }
    case 'choose_destination':
      state.turnPhase = 'AWAITING_TILE_SELECTION'
      record(state, `${player.name} chọn một ô để bay tới.`)
      break
    case 'move_and_double_rent':
      advanceTo(state, card.destination, diceTotal, 2)
      break
  }
}

function resolveLanding(state: GameState, diceTotal: number, rentMultiplier = 1) {
  if (state.turnPhase === 'FINISHED') return
  const player = current(state)
  const space = board[player.position]
  if ('price' in space) {
    const ownership = state.properties[space.index]
    if (!ownership) state.turnPhase = 'BUY'
    else if (!ownership.mortgaged && ownership.ownerId !== player.id) {
      const owner = state.players[ownership.ownerId]
      const fee = space.type === 'beach' ? 'phí du lịch' : 'tiền thuê'
      const amount = propertyRent(state, space, diceTotal) * rentMultiplier
      charge(state, player, amount, `${fee} cho ${owner.name}`, [owner])
    }
    return
  }

  switch (space.type) {
    case 'tax':
      charge(state, player, space.amount, 'tiền thuế vào quỹ Bãi Đỗ Xe', 'pot')
      break
    case 'free_parking': {
      const pot = state.freeParkingPot
      player.cash += pot
      state.freeParkingPot = 0
      if (pot > 0) record(state, `${player.name} nhận ${currency.format(pot)} từ quỹ Bãi Đỗ Xe.`)
      finishIfWon(state)
      break
    }
    case 'go_to_jail':
      sendToJail(state)
      break
    case 'community_chest':
    case 'chance':
      drawCard(state, space.type, diceTotal)
      break
  }
}

export function selectTargetTile(state: GameState, targetTileId: number): GameState {
  if (state.turnPhase !== 'AWAITING_TILE_SELECTION'
    || !Number.isInteger(targetTileId) || targetTileId < 0 || targetTileId >= board.length) return state

  const next = structuredClone(state)
  const [first, second] = next.lastDice ?? [0, 0]
  next.turnPhase = 'END'
  record(next, `${current(next).name} bay tới ${board[targetTileId].name}.`)
  advanceTo(next, targetTileId, first + second)
  return next
}

export function rollDiceAndMove(state: GameState, diceOverride?: Dice): GameState {
  if (state.turnPhase !== 'ROLL') return state
  if (diceOverride && (diceOverride.length !== 2
    || !diceOverride.every(value => Number.isInteger(value) && value >= 1 && value <= 6))) {
    throw new RangeError('Mỗi xúc xắc phải có giá trị nguyên từ 1 đến 6.')
  }

  const next = structuredClone(state)
  const dice: Dice = diceOverride ? [...diceOverride] : [
    1 + Math.floor(nextRandom(next) * 6),
    1 + Math.floor(nextRandom(next) * 6),
  ]
  const [first, second] = dice
  const doubles = first === second
  const player = current(next)
  next.lastDice = dice
  next.lastCard = null
  next.turnPhase = 'END'
  record(next, `${player.name} tung ${first} và ${second}${doubles ? ' (đôi)' : ''}.`)

  if (player.inJail) {
    if (!doubles && ++player.jailTurns < 3) {
      record(next, `${player.name} vẫn ở tù sau lần thử thứ ${player.jailTurns}.`)
      return next
    }
    if (!doubles) charge(next, player, JAIL_FINE, 'tiền phạt ra tù', 'bank')
    if (player.bankrupt) return next
    clearJail(player)
    record(next, `${player.name} ra tù.`)
  } else {
    next.consecutiveDoubles = doubles ? next.consecutiveDoubles + 1 : 0
    if (next.consecutiveDoubles === 3) {
      sendToJail(next)
      return next
    }
    next.extraRoll = doubles
  }

  move(next, first + second)
  resolveLanding(next, first + second)
  return next
}

export function buyProperty(state: GameState): GameState {
  const player = current(state)
  const space = board[player.position]
  if (state.turnPhase !== 'BUY' || !('price' in space) || state.properties[space.index]
    || player.cash < space.price) return state

  const next = structuredClone(state)
  current(next).cash -= space.price
  next.properties[space.index] = { ownerId: player.id, buildings: 0, mortgaged: false }
  next.turnPhase = 'END'
  record(next, `${player.name} mua ${space.name} với giá ${currency.format(space.price)}.`)
  finishIfWon(next)
  return next
}

function ownedProperty(state: GameState, index: number) {
  if (state.turnPhase === 'FINISHED' || state.turnPhase === 'AWAITING_TILE_SELECTION'
    || current(state).bankrupt) return
  const space = board[index]
  const ownership = state.properties[index]
  if (space && 'price' in space && ownership?.ownerId === current(state).id) {
    return { space, ownership }
  }
}

export function buildHouse(state: GameState, index: number): GameState {
  const owned = ownedProperty(state, index)
  if (!owned || owned.space.type !== 'property') return state
  const { space, ownership } = owned
  if (ownership.buildings === 5 || current(state).cash < space.houseCost
    || !ownedGroup(state, space, ownership.ownerId).every(asset => (
      !asset.mortgaged && asset.buildings >= ownership.buildings
    ))) return state

  const next = structuredClone(state)
  next.properties[index]!.buildings++
  current(next).cash -= space.houseCost
  const building = ownership.buildings === 4 ? 'khách sạn' : 'nhà'
  record(next, `${current(next).name} xây ${building} ở ${space.name}.`)
  return next
}

export function sellHouse(state: GameState, index: number): GameState {
  const owned = ownedProperty(state, index)
  if (!owned || owned.space.type !== 'property'
    || !canSellBuilding(state, owned.space, owned.ownership.ownerId, owned.ownership.buildings)) return state

  const next = structuredClone(state)
  next.properties[index]!.buildings--
  current(next).cash += owned.space.houseCost / 2
  const building = owned.ownership.buildings === 5 ? 'khách sạn' : 'nhà'
  record(next, `${current(next).name} bán ${building} ở ${owned.space.name}.`)
  return next
}

export function mortgageProperty(state: GameState, index: number): GameState {
  const owned = ownedProperty(state, index)
  if (!owned || owned.ownership.mortgaged || (owned.space.type === 'property'
    && ownedGroup(state, owned.space, owned.ownership.ownerId).some(peer => peer.buildings > 0))) return state

  const next = structuredClone(state)
  next.properties[index]!.mortgaged = true
  current(next).cash += owned.space.mortgageValue
  record(next, `${current(next).name} thế chấp ${owned.space.name} và nhận ${currency.format(owned.space.mortgageValue)}.`)
  return next
}

export function unmortgageProperty(state: GameState, index: number): GameState {
  const owned = ownedProperty(state, index)
  if (!owned?.ownership.mortgaged) return state
  const price = owned.space.mortgageValue * 110 / 100
  if (current(state).cash < price) return state

  const next = structuredClone(state)
  next.properties[index]!.mortgaged = false
  current(next).cash -= price
  record(next, `${current(next).name} chuộc ${owned.space.name} với giá ${currency.format(price)}.`)
  finishIfWon(next)
  return next
}

export function payJailFine(state: GameState): GameState {
  if (state.turnPhase !== 'ROLL' || !current(state).inJail || current(state).cash < JAIL_FINE) return state
  const next = structuredClone(state)
  current(next).cash -= JAIL_FINE
  clearJail(current(next))
  record(next, `${current(next).name} nộp ${currency.format(JAIL_FINE)} để ra tù.`)
  return next
}

export function useJailCard(state: GameState): GameState {
  if (state.turnPhase !== 'ROLL' || !current(state).inJail || current(state).jailCards === 0) return state
  const next = structuredClone(state)
  current(next).jailCards--
  clearJail(current(next))
  record(next, `${current(next).name} dùng thẻ ra tù.`)
  return next
}

export function endTurn(state: GameState): GameState {
  if (state.turnPhase !== 'BUY' && state.turnPhase !== 'END') return state
  const next = structuredClone(state)
  if (state.turnPhase === 'BUY') {
    const player = current(next)
    record(next, `${player.name} bỏ qua quyền mua ${board[player.position].name}.`)
  }
  next.turnPhase = 'ROLL'
  if (!next.extraRoll) {
    do {
      next.currentPlayer = (next.currentPlayer + 1) % next.players.length
    } while (current(next).bankrupt)
    next.consecutiveDoubles = 0
    record(next, `Đến lượt ${current(next).name}.`)
  } else {
    record(next, `${current(next).name} được tung thêm.`)
  }
  next.extraRoll = false
  next.lastDice = null
  next.lastCard = null
  return next
}
