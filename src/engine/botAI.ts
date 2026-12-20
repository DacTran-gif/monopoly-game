import { board, JAIL_FINE, FREE_PARKING_POSITION, START_SALARY } from '../data/boardData'
import { BID_INCREMENT, actingPlayerId, buildHouse } from './gameEngine'
import type { GameAction, GameState, Land, Player, TradeSide } from './types'

const cashReserve = 150_000_000

function chooseDestination(state: GameState, player: Player): number {
  if (state.freeParkingPot >= cashReserve) return FREE_PARKING_POSITION

  let bestLand: { index: number; price: number } | undefined
  for (const space of board) {
    if ((space.type !== 'beach' && space.type !== 'property') || state.properties[space.index]) continue

    const salary = space.index < player.position ? START_SALARY : 0
    if (player.cash + salary - space.price <= cashReserve) continue
    if (space.type === 'beach') return space.index
    if (!bestLand || space.price > bestLand.price) bestLand = space
  }
  return bestLand?.index ?? 0
}

function tradeValue(state: GameState, receiver: number, incoming: TradeSide, outgoing: TradeSide) {
  let total = incoming.cash + incoming.jailCards * JAIL_FINE
  for (const index of incoming.properties) {
    const space = board[index]
    if (!('price' in space)) continue
    const value = state.properties[index]?.mortgaged ? space.price / 2 : space.price
    const completes = space.type === 'property' && board.every(peer =>
      peer.type !== 'property' || peer.color !== space.color || incoming.properties.includes(peer.index)
      || (state.properties[peer.index]?.ownerId === receiver && !outgoing.properties.includes(peer.index)))
    total += completes ? value * 1.5 : value
  }
  return total
}

function acceptsOffer(state: GameState) {
  const { fromId, toId, give, take } = state.trade!
  const breaksSet = take.properties.some(index => {
    const space = board[index]
    return space.type === 'property' && board.every(peer => peer.type !== 'property'
      || peer.color !== space.color || state.properties[peer.index]?.ownerId === toId)
  })
  return !breaksSet && tradeValue(state, toId, give, take) * 10 >= tradeValue(state, fromId, take, give) * 11
}

export function getBasicBotAction(state: GameState): GameAction | undefined {
  const player = state.players[actingPlayerId(state)]
  const { turnPhase } = state
  if (player.kind !== 'bot' || turnPhase === 'FINISHED') return
  if (player.bankrupt) return turnPhase === 'END' ? { kind: 'endTurn' } : undefined

  if (state.trade) return acceptsOffer(state) ? { kind: 'acceptTrade' } : { kind: 'rejectTrade' }

  if (turnPhase === 'AUCTION' && state.auction) {
    const space = board[state.auction.index]
    if (!('price' in space)) return
    const completesSet = space.type === 'property' && board.every(peer =>
      peer.type !== 'property' || peer.color !== space.color || peer.index === space.index
      || state.properties[peer.index]?.ownerId === player.id)
    const limit = Math.min(space.price * (completesSet ? 1.5 : 1.2), player.cash - cashReserve)
    const amount = state.auction.highestBid + BID_INCREMENT
    return amount <= limit ? { kind: 'placeBid', amount } : { kind: 'passBid' }
  }

  if (turnPhase === 'ROLL') {
    if (player.inJail && player.jailCards > 0) return { kind: 'useJailCard' }
    return { kind: 'roll' }
  }

  if (turnPhase === 'AWAITING_TILE_SELECTION') {
    const destination = chooseDestination(state, player)
    return { kind: 'selectTile', index: destination }
  }

  const landedSpace = board[player.position]
  if (turnPhase === 'BUY' && 'price' in landedSpace && !state.properties[landedSpace.index]
    && player.cash - landedSpace.price > cashReserve) return { kind: 'buy' }

  const buildOn = [landedSpace, ...board.filter(space => space !== landedSpace)].find(space => (
    space.type === 'property'
    && state.properties[space.index]?.ownerId === player.id
    && player.cash - space.houseCost > cashReserve
    && buildHouse(state, space.index) !== state
  ))
  if (buildOn) return { kind: 'build', index: buildOn.index }

  return { kind: 'endTurn' }
}

const setReserve = 50_000_000
const purchasable = board.filter(space => 'price' in space)
const lands = board.filter((space): space is Land => space.type === 'property')

function ownsRest(state: GameState, player: Player, land: Land) {
  return lands.every(peer => peer.color !== land.color || peer.index === land.index
    || state.properties[peer.index]?.ownerId === player.id)
}

function bestRedemption(state: GameState, player: Player) {
  let fallback: number | undefined
  for (const space of purchasable) {
    const asset = state.properties[space.index]
    if (!asset?.mortgaged || asset.ownerId !== player.id
      || player.cash - space.mortgageValue * 110 / 100 <= cashReserve) continue
    if (space.type === 'property' && ownsRest(state, player, space)) return space.index
    fallback ??= space.index
  }
  return fallback
}

function bestBuild(state: GameState, player: Player) {
  const options = []
  for (const land of lands) {
    const asset = state.properties[land.index]
    if (asset?.ownerId !== player.id || asset.mortgaged || asset.buildings >= 5
      || player.cash - land.houseCost <= cashReserve) continue
    const level = asset.buildings
    const emptySet = level === 0 && lands.every(peer => peer.color !== land.color
      || (state.properties[peer.index]?.ownerId === player.id && state.properties[peer.index]?.buildings === 0))
    const currentRent = land.rentTiers[level] * (emptySet ? 1.5 : 1)
    const gain = land.rentTiers[level + 1] - currentRent
    options.push({ index: land.index, score: gain / land.houseCost })
  }
  options.sort((a, b) => b.score - a.score)
  return options.find(option => buildHouse(state, option.index) !== state)?.index
}

export interface BotConfig {
  buyToCompleteSet: boolean
  unmortgage: boolean
  payJailEarly: boolean
  buildByRentGain: boolean
}

export const defaultBotConfig: Readonly<BotConfig> = {
  buyToCompleteSet: true,
  unmortgage: true,
  payJailEarly: false,
  buildByRentGain: true,
}

export function getBotAction(state: GameState, config: Readonly<BotConfig> = defaultBotConfig): GameAction | undefined {
  const player = state.players[actingPlayerId(state)]
  const phase = state.turnPhase
  if (player.kind !== 'bot' || player.bankrupt || state.trade
    || (phase !== 'ROLL' && phase !== 'BUY' && phase !== 'END')) return getBasicBotAction(state)

  if (config.payJailEarly && phase === 'ROLL' && player.inJail && player.jailTurns === 0 && player.cash >= JAIL_FINE
    && purchasable.filter(space => !state.properties[space.index]).length >= 10) return { kind: 'payJailFine' }

  const space = board[player.position]
  if (phase === 'BUY' && 'price' in space && !state.properties[space.index]) {
    const remaining = player.cash - space.price
    if (remaining > cashReserve || (config.buyToCompleteSet && space.type === 'property' && remaining >= setReserve
      && ownsRest(state, player, space))) return { kind: 'buy' }
  }

  const redeem = config.unmortgage ? bestRedemption(state, player) : undefined
  if (redeem !== undefined) return { kind: 'unmortgage', index: redeem }
  if (phase === 'ROLL' || !config.buildByRentGain) return getBasicBotAction(state)

  const build = bestBuild(state, player)
  return build === undefined ? { kind: 'endTurn' } : { kind: 'build', index: build }
}

// Cả hai chế độ dùng bot cũ vì bot mới thắng 2.472/5.000 ván (seed 1–5.000).
export function chooseBotAction(state: GameState): GameAction | undefined {
  return getBasicBotAction(state)
}
