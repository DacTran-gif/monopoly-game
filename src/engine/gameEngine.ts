import { board, cards, JAIL_FINE, JAIL_POSITION, START_SALARY, STARTING_CASH, winNetWorth } from '../data/boardData'
import { formatMoney } from '../shared/money'
import type { BoardSpace, Deck, Dice, EndReason, GameAction, GameState, Land, Player, PlayerKind, Property, TradeOffer, TradeSide } from './types'

const properties = board.filter((space): space is Property => 'price' in space)
const lands = properties.filter((space): space is Land => space.type === 'property')
const deckNames: Record<Deck, string> = { chance: 'Cơ Hội', community_chest: 'Khí Vận' }
const eventLimit = 50

function record(state: GameState, message: string) {
  state.events.push(message)
  if (state.events.length > eventLimit) state.events.shift()
}

function beginAction(state: GameState): GameState {
  const next = structuredClone(state)
  next.effects = []
  next.actionId++
  return next
}

function adjustCash(state: GameState, player: Player, amount: number) {
  if (amount === 0) return
  player.cash += amount
  state.effects.push({ type: 'cash', playerId: player.id, amount })
}

function adjustPot(state: GameState, amount: number) {
  if (amount === 0) return
  state.freeParkingPot += amount
  state.effects.push({ type: 'pot', amount })
}

function changeBuildings(state: GameState, index: number, delta: 1 | -1) {
  const asset = state.properties[index]!
  asset.buildings += delta
  state.effects.push({ type: 'build', playerId: asset.ownerId, index, buildings: asset.buildings })
}

function setMortgage(state: GameState, index: number, mortgaged: boolean) {
  const asset = state.properties[index]!
  asset.mortgaged = mortgaged
  state.effects.push({ type: 'mortgage', playerId: asset.ownerId, index, mortgaged })
}

function nextRandom(state: GameState): number {
  state.randomSeed = (Math.imul(1664525, state.randomSeed) + 1013904223) >>> 0
  return state.randomSeed / 2 ** 32
}

export interface GameOptions {
  timeLimitMinutes?: number | null
}

export function initGame(
  names: readonly string[], seed = 1, playerKinds: readonly PlayerKind[] = [], options: GameOptions = {},
): GameState {
  if (names.length < 2 || names.length > 6) throw new RangeError('Cần từ hai đến sáu người chơi.')
  const timeLimitMinutes = options.timeLimitMinutes ?? null
  if (timeLimitMinutes !== null && !(Number.isSafeInteger(timeLimitMinutes) && timeLimitMinutes > 0)) {
    throw new RangeError('Thời lượng ván phải là số phút nguyên dương.')
  }

  const state: GameState = {
    trade: null, auction: null, effects: [], actionId: 0,
    players: names.map((name, id) => ({
      id, name, kind: playerKinds[id] ?? 'human', cash: STARTING_CASH, position: 0, inJail: false,
      jailTurns: 0, jailCards: 0, bankrupt: false,
    })),
    properties: {}, currentPlayer: 0, turnPhase: 'ROLL', extraRoll: false, freeParkingPot: 0,
    consecutiveDoubles: 0, lastDice: null, lastCard: null, winnerId: null, endReason: null, round: 1, timeLimitMinutes,
    worthHistory: [names.map(() => STARTING_CASH)],
    randomSeed: seed >>> 0,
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

export function actingPlayerId(state: GameState): number {
  if (state.trade) return state.trade.toId
  if (state.turnPhase === 'AUCTION' && state.auction) return state.auction.bidders[state.auction.turn]
  return state.currentPlayer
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

function recordWorth(state: GameState) {
  state.worthHistory.push(state.players.map(player => calculateNetWorth(state, player.id)))
}

function declareWinner(state: GameState, winner: Player, reason: EndReason) {
  recordWorth(state)
  state.winnerId = winner.id
  state.endReason = reason
  state.effects.push({ type: 'win', playerId: winner.id })
  state.turnPhase = 'FINISHED'
  state.extraRoll = false
  record(state, `${winner.name} thắng ván chơi!`)
}

function finishIfWon(state: GameState): boolean {
  if (state.turnPhase === 'FINISHED') return true
  const target = winNetWorth(state.players.length)
  const survivors = state.players.filter(player => !player.bankrupt)
  const winner = survivors.length === 1 ? survivors[0] : survivors.find(player => (
    calculateNetWorth(state, player.id) >= target
  ))
  if (!winner) return false
  declareWinner(state, winner, survivors.length === 1 ? 'lastStanding' : 'target')
  return true
}

/** Hết thời lượng ván: người còn chơi có tổng tài sản cao nhất thắng, bằng nhau thì người ngồi trước. */
/** Kết thúc ván theo tổng tài sản: người còn chơi giàu nhất thắng, bằng nhau thì người ngồi trước thắng. */
function endByWorth(state: GameState, reason: 'time' | 'early', lead: string): GameState {
  const next = beginAction(state)
  next.auction = null
  next.trade = null
  const survivors = next.players.filter(player => !player.bankrupt)
  const worth = survivors.map(player => calculateNetWorth(next, player.id))
  const best = worth.indexOf(Math.max(...worth))
  record(next, `${lead} ${survivors[best].name} có tổng tài sản cao nhất: ${formatMoney(worth[best])}.`)
  declareWinner(next, survivors[best], reason)
  return next
}

export function endByTime(state: GameState): GameState {
  if (state.timeLimitMinutes === null || state.turnPhase === 'FINISHED') return state
  return endByWorth(state, 'time', 'Hết giờ.')
}

/** Người chơi chủ động kết thúc ván trên máy này. Ván online không nhận hành động này. */
export function endEarly(state: GameState): GameState {
  if (state.turnPhase === 'FINISHED') return state
  return endByWorth(state, 'early', 'Ván kết thúc sớm.')
}

/** Suy ra lý do kết thúc cho ván lưu từ trước khi có `endReason`. */
export function inferEndReason(state: GameState): EndReason | null {
  if (state.winnerId === null) return null
  if (state.players.filter(player => !player.bankrupt).length === 1) return 'lastStanding'
  return calculateNetWorth(state, state.winnerId) >= winNetWorth(state.players.length) ? 'target' : 'time'
}

function clearJail(state: GameState, player: Player) {
  if (player.inJail) state.effects.push({ type: 'jail', playerId: player.id, inJail: false })
  player.inJail = false
  player.jailTurns = 0
}

function sendToJail(state: GameState) {
  const player = current(state)
  state.effects.push({ type: 'teleport', playerId: player.id, from: player.position, to: JAIL_POSITION })
  player.position = JAIL_POSITION
  state.effects.push({ type: 'jail', playerId: player.id, inJail: true })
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
    changeBuildings(state, land.index, -1)
    adjustCash(state, player, land.houseCost / 2)
    record(state, `${player.name} bán ${building} ở ${land.name} để trả nợ.`)
  }
  for (const space of owned) {
    if (player.cash >= amount) break
    const ownership = state.properties[space.index]!
    if (ownership.mortgaged || (space.type === 'property'
      && ownedGroup(state, space, player.id).some(peer => peer.buildings > 0))) continue
    setMortgage(state, space.index, true)
    adjustCash(state, player, space.mortgageValue)
    record(state, `${player.name} thế chấp ${space.name} để trả nợ.`)
  }

  const paid = Math.min(amount, player.cash)
  adjustCash(state, player, -paid)
  if (destination === 'pot') {
    adjustPot(state, paid)
  } else if (destination !== 'bank') {
    const share = Math.floor(paid / destination.length)
    const remainder = paid % destination.length
    destination.forEach((recipient, index) => {
      adjustCash(state, recipient, share + (index < remainder ? 1 : 0))
    })
  }
  if (amount > 0) {
    const payment = paid < amount
      ? `${formatMoney(paid)} trên ${formatMoney(amount)}`
      : formatMoney(paid)
    record(state, `${player.name} trả ${payment} ${reason}.`)
  }
  if (paid < amount) {
    player.bankrupt = true
    clearJail(state, player)
    state.effects.push({ type: 'bankrupt', playerId: player.id })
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

export const beachFees = [15_000_000, 30_000_000, 60_000_000, 120_000_000] as const
const companyRates = [2_000_000, 5_000_000] as const
const landLabels = ['Đất trống', '1 nhà', '2 nhà', '3 nhà', '4 nhà', 'Khách sạn']

function rentTier(state: GameState, space: Property) {
  const ownership = state.properties[space.index]
  if (!ownership) return -1
  if (space.type === 'property') return ownership.buildings
  return properties.filter(peer => peer.type === space.type
    && state.properties[peer.index]?.ownerId === ownership.ownerId).length - 1
}

export function rentTable(space: BoardSpace, state?: GameState) {
  if (!('price' in space)) return null
  const rates = space.type === 'property' ? space.rentTiers
    : space.type === 'beach' ? beachFees : companyRates
  return {
    rows: rates.map((amount, index) => ({
      label: space.type === 'property' ? landLabels[index]
        : `${index + 1} ${space.type === 'beach' ? 'bãi biển' : 'công ty'}`,
      amount,
    })),
    activeIndex: state ? rentTier(state, space) : -1,
    houseCost: space.type === 'property' ? space.houseCost : undefined,
    mortgageValue: space.mortgageValue,
  }
}

function propertyRent(state: GameState, property: Property, diceTotal: number) {
  const ownership = state.properties[property.index]!
  if (property.type === 'property') {
    const emptySet = group(property).every(space => {
      const peer = state.properties[space.index]
      return peer?.ownerId === ownership.ownerId && peer.buildings === 0
    })
    return property.rentTiers[ownership.buildings] * (emptySet ? 1.5 : 1)
  }

  const tier = rentTier(state, property)
  if (property.type === 'beach') return beachFees[tier]
  return diceTotal * companyRates[tier]
}

function move(state: GameState, steps: number) {
  const player = current(state)
  const from = player.position
  const destination = from + steps
  player.position = (destination % board.length + board.length) % board.length
  state.effects.push({ type: 'move', playerId: player.id, from, to: player.position, steps })
  if (destination >= board.length || player.position === 0) {
    adjustCash(state, player, START_SALARY)
    record(state, `${player.name} nhận ${formatMoney(START_SALARY)} qua Xuất Phát.`)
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
  state.effects.push({ type: 'card', playerId: player.id, deck, text: card.text })
  record(state, `${player.name} rút thẻ ${deckNames[deck]} · ${card.text}`)
  switch (card.kind) {
    case 'cash':
      if (card.amount >= 0) {
        adjustCash(state, player, card.amount)
        record(state, `${player.name} nhận ${formatMoney(card.amount)}.`)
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
      adjustCash(state, player, pot)
      adjustPot(state, -pot)
      if (pot > 0) record(state, `${player.name} nhận ${formatMoney(pot)} từ quỹ Bãi Đỗ Xe.`)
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
    || targetTileId === current(state).position
    || !Number.isInteger(targetTileId) || targetTileId < 0 || targetTileId >= board.length) return state

  const next = beginAction(state)
  const [first, second] = next.lastDice ?? [0, 0]
  next.turnPhase = 'END'
  record(next, `${current(next).name} bay tới ${board[targetTileId].name}.`)
  advanceTo(next, targetTileId, first + second)
  return next
}

export function rollDiceAndMove(state: GameState, diceOverride?: Dice): GameState {
  if (state.trade || state.turnPhase !== 'ROLL') return state
  if (diceOverride && (diceOverride.length !== 2
    || !diceOverride.every(value => Number.isInteger(value) && value >= 1 && value <= 6))) {
    throw new RangeError('Mỗi xúc xắc phải có giá trị nguyên từ 1 đến 6.')
  }

  const next = beginAction(state)
  const dice: Dice = diceOverride ? [...diceOverride] : [
    1 + Math.floor(nextRandom(next) * 6),
    1 + Math.floor(nextRandom(next) * 6),
  ]
  const [first, second] = dice
  const doubles = first === second
  const player = current(next)
  next.lastDice = dice
  next.effects.push({ type: 'dice', playerId: player.id, dice: [...dice] })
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
    clearJail(next, player)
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

  const next = beginAction(state)
  adjustCash(next, current(next), -space.price)
  next.properties[space.index] = { ownerId: player.id, buildings: 0, mortgaged: false }
  next.effects.push({ type: 'buy', playerId: player.id, index: space.index })
  next.turnPhase = 'END'
  record(next, `${player.name} mua ${space.name} với giá ${formatMoney(space.price)}.`)
  finishIfWon(next)
  return next
}

function ownedProperty(state: GameState, index: number) {
  if (state.trade || state.turnPhase === 'AUCTION' || state.turnPhase === 'FINISHED' || state.turnPhase === 'AWAITING_TILE_SELECTION'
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

  const next = beginAction(state)
  changeBuildings(next, index, 1)
  adjustCash(next, current(next), -space.houseCost)
  const building = ownership.buildings === 4 ? 'khách sạn' : 'nhà'
  record(next, `${current(next).name} xây ${building} ở ${space.name}.`)
  return next
}

export function sellHouse(state: GameState, index: number): GameState {
  const owned = ownedProperty(state, index)
  if (!owned || owned.space.type !== 'property'
    || !canSellBuilding(state, owned.space, owned.ownership.ownerId, owned.ownership.buildings)) return state

  const next = beginAction(state)
  changeBuildings(next, index, -1)
  adjustCash(next, current(next), owned.space.houseCost / 2)
  const building = owned.ownership.buildings === 5 ? 'khách sạn' : 'nhà'
  record(next, `${current(next).name} bán ${building} ở ${owned.space.name}.`)
  return next
}

export function mortgageProperty(state: GameState, index: number): GameState {
  const owned = ownedProperty(state, index)
  if (!owned || owned.ownership.mortgaged || (owned.space.type === 'property'
    && ownedGroup(state, owned.space, owned.ownership.ownerId).some(peer => peer.buildings > 0))) return state

  const next = beginAction(state)
  setMortgage(next, index, true)
  adjustCash(next, current(next), owned.space.mortgageValue)
  record(next, `${current(next).name} thế chấp ${owned.space.name} và nhận ${formatMoney(owned.space.mortgageValue)}.`)
  return next
}

export function unmortgageProperty(state: GameState, index: number): GameState {
  const owned = ownedProperty(state, index)
  if (!owned?.ownership.mortgaged) return state
  const price = owned.space.mortgageValue * 110 / 100
  if (current(state).cash < price) return state

  const next = beginAction(state)
  setMortgage(next, index, false)
  adjustCash(next, current(next), -price)
  record(next, `${current(next).name} chuộc ${owned.space.name} với giá ${formatMoney(price)}.`)
  finishIfWon(next)
  return next
}

export function payJailFine(state: GameState): GameState {
  if (state.trade || state.turnPhase !== 'ROLL' || !current(state).inJail || current(state).cash < JAIL_FINE) return state
  const next = beginAction(state)
  adjustCash(next, current(next), -JAIL_FINE)
  clearJail(next, current(next))
  record(next, `${current(next).name} nộp ${formatMoney(JAIL_FINE)} để ra tù.`)
  return next
}

export function useJailCard(state: GameState): GameState {
  if (state.trade || state.turnPhase !== 'ROLL' || !current(state).inJail || current(state).jailCards === 0) return state
  const next = beginAction(state)
  current(next).jailCards--
  clearJail(next, current(next))
  record(next, `${current(next).name} dùng thẻ ra tù.`)
  return next
}

export const BID_INCREMENT = 10_000_000

function startAuction(state: GameState): GameState {
  const player = current(state)
  const space = board[player.position]
  if (!('price' in space) || state.properties[space.index] || player.bankrupt) return state
  const next = beginAction(state)
  const split = state.currentPlayer + 1
  const bidders = [...state.players.slice(split), ...state.players.slice(0, split)]
    .filter(candidate => !candidate.bankrupt).map(candidate => candidate.id)
  next.auction = { index: space.index, highestBid: 0, highestBidderId: null, bidders, turn: 0 }
  next.turnPhase = 'AUCTION'
  next.effects.push({ type: 'auction_start', playerId: player.id, index: space.index })
  record(next, `${player.name} bỏ qua quyền mua ${space.name}. Bắt đầu đấu giá.`)
  return next
}

function advanceAuction(next: GameState): GameState {
  const auction = next.auction!
  const { index, bidders, highestBid, highestBidderId } = auction
  if (bidders.length > 1 || (bidders.length === 1 && bidders[0] !== highestBidderId)) {
    auction.turn %= bidders.length
    return next
  }

  next.auction = null
  next.turnPhase = 'END'
  next.effects.push({ type: 'auction_result', index, playerId: highestBidderId, amount: highestBid })
  const name = board[index].name
  if (highestBidderId === null) {
    record(next, `Không ai trả giá. ${name} vẫn thuộc ngân hàng.`)
  } else {
    const winner = next.players[highestBidderId]
    adjustCash(next, winner, -highestBid)
    next.properties[index] = { ownerId: winner.id, buildings: 0, mortgaged: false }
    next.effects.push({ type: 'buy', playerId: winner.id, index })
    record(next, `${winner.name} thắng đấu giá ${name} với giá ${formatMoney(highestBid)}.`)
    finishIfWon(next)
  }
  return next
}

export function placeBid(state: GameState, amount: number): GameState {
  if (state.turnPhase !== 'AUCTION' || !state.auction || !Number.isSafeInteger(amount)
    || amount < state.auction.highestBid + BID_INCREMENT) return state
  const player = state.players[actingPlayerId(state)]
  if (amount > player.cash) return state
  const next = beginAction(state)
  const auction = next.auction!
  auction.highestBid = amount
  auction.highestBidderId = player.id
  auction.turn++
  next.effects.push({ type: 'bid', index: auction.index, playerId: player.id, amount })
  record(next, `${player.name} trả ${formatMoney(amount)} cho ${board[auction.index].name}.`)
  return advanceAuction(next)
}

export function passBid(state: GameState): GameState {
  if (state.turnPhase !== 'AUCTION' || !state.auction) return state
  const next = beginAction(state)
  const auction = next.auction!
  const [playerId] = auction.bidders.splice(auction.turn, 1)
  next.effects.push({ type: 'pass', index: auction.index, playerId })
  record(next, `${next.players[playerId].name} bỏ đấu giá ${board[auction.index].name}.`)
  return advanceAuction(next)
}

export function endTurn(state: GameState): GameState {
  if (state.trade) return state
  if (state.turnPhase === 'BUY') return startAuction(state)
  if (state.turnPhase !== 'END') return state
  const next = beginAction(state)
  next.turnPhase = 'ROLL'
  if (!next.extraRoll) {
    const previous = next.currentPlayer
    do {
      next.currentPlayer = (next.currentPlayer + 1) % next.players.length
    } while (current(next).bankrupt)
    if (next.currentPlayer <= previous) {
      recordWorth(next)
      next.round++
    }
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

export function tradeBlockReason(state: GameState, ownerId: number, index: number) {
  const space = board[index]
  if (!Number.isInteger(index) || !space || !('price' in space)
    || state.properties[index]?.ownerId !== ownerId) return 'Không thuộc người đưa'
  if (space.type === 'property' && group(space).some(peer => state.properties[peer.index]?.buildings)) {
    return 'Bộ màu còn nhà hoặc khách sạn'
  }
}

function validSide(state: GameState, player: Player, side: TradeSide) {
  return !!side && Array.isArray(side.properties)
    && new Set(side.properties).size === side.properties.length
    && side.properties.every(index => !tradeBlockReason(state, player.id, index))
    && Number.isSafeInteger(side.cash) && side.cash >= 0 && side.cash <= player.cash
    && Number.isSafeInteger(side.jailCards) && side.jailCards >= 0 && side.jailCards <= player.jailCards
    && (side.properties.length > 0 || side.cash > 0 || side.jailCards > 0)
}

export function isValidTrade(state: GameState, offer: TradeOffer): boolean {
  if (!offer || (state.turnPhase !== 'ROLL' && state.turnPhase !== 'END')
    || offer.fromId !== state.currentPlayer || offer.toId === offer.fromId
    || !Number.isInteger(offer.toId)) return false
  const from = current(state)
  const to = state.players[offer.toId]
  return !!to && !from.bankrupt && !to.bankrupt
    && validSide(state, from, offer.give) && validSide(state, to, offer.take)
    && Number.isSafeInteger(from.cash - offer.give.cash + offer.take.cash)
    && Number.isSafeInteger(to.cash - offer.take.cash + offer.give.cash)
}

export function proposeTrade(state: GameState, offer: TradeOffer): GameState {
  if (state.trade || !isValidTrade(state, offer)) return state
  const next = beginAction(state)
  next.trade = structuredClone(offer)
  record(next, `${current(state).name} đề nghị giao dịch với ${state.players[offer.toId].name}.`)
  return next
}

function transferSide(state: GameState, from: Player, to: Player, side: TradeSide) {
  for (const index of side.properties) state.properties[index]!.ownerId = to.id
  from.jailCards -= side.jailCards
  to.jailCards += side.jailCards
  adjustCash(state, from, -side.cash)
  adjustCash(state, to, side.cash)
  const items = side.properties.map(index => board[index].name)
  if (side.cash) items.push(formatMoney(side.cash))
  if (side.jailCards) items.push(`${side.jailCards} thẻ ra tù`)
  record(state, `${from.name} chuyển cho ${to.name}: ${items.join(', ')}.`)
}

export function acceptTrade(state: GameState): GameState {
  if (!state.trade || !isValidTrade(state, state.trade)) return state
  const { fromId, toId, give, take } = state.trade
  const next = beginAction(state)
  next.trade = null
  const from = next.players[fromId]
  const to = next.players[toId]
  record(next, `${to.name} đồng ý giao dịch với ${from.name}.`)
  transferSide(next, from, to, give)
  transferSide(next, to, from, take)
  finishIfWon(next)
  return next
}

export function rejectTrade(state: GameState): GameState {
  if (!state.trade) return state
  const next = beginAction(state)
  next.trade = null
  record(next, `${state.players[state.trade.toId].name} từ chối giao dịch với ${current(state).name}.`)
  return next
}

export function applyAction(state: GameState, action: GameAction): GameState {
  switch (action.kind) {
    case 'roll': return rollDiceAndMove(state)
    case 'buy': return buyProperty(state)
    case 'endTurn': return endTurn(state)
    case 'build': return buildHouse(state, action.index)
    case 'sell': return sellHouse(state, action.index)
    case 'mortgage': return mortgageProperty(state, action.index)
    case 'unmortgage': return unmortgageProperty(state, action.index)
    case 'payJailFine': return payJailFine(state)
    case 'useJailCard': return useJailCard(state)
    case 'selectTile': return selectTargetTile(state, action.index)
    case 'placeBid': return placeBid(state, action.amount)
    case 'passBid': return passBid(state)
    case 'proposeTrade': return proposeTrade(state, action.offer)
    case 'acceptTrade': return acceptTrade(state)
    case 'rejectTrade': return rejectTrade(state)
    case 'timeUp': return endByTime(state)
    case 'endEarly': return endEarly(state)
  }
}
