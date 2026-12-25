import { board } from './data/boardData'
import { BID_INCREMENT, inferEndReason, isValidTrade } from './engine/gameEngine'
import type { GameState } from './engine/types'

const storageKey = 'monopoly_game_save_1b_v1'
const saveVersion = 7

export interface Session {
  game: GameState
  tokenColors: string[]
  /** Thời gian đã chơi (mili giây), chỉ tính khi đang mở ván. */
  elapsedMs?: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function integerIn(value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
}

function isCard(value: unknown): boolean {
  if (!isRecord(value) || typeof value.text !== 'string') return false

  switch (value.kind) {
    case 'cash':
      return integerIn(value.amount, -Number.MAX_SAFE_INTEGER)
    case 'collect_from_all':
    case 'pay_to_all':
    case 'collect_from_richest':
      return integerIn(value.amount, 0)
    case 'move':
    case 'move_and_double_rent':
      return integerIn(value.destination, 0, board.length - 1)
    case 'back':
      return integerIn(value.spaces, 1, board.length - 1)
    case 'repairs':
      return integerIn(value.perHouse, 0) && integerIn(value.perHotel, 0)
    default:
      return value.kind === 'jail' || value.kind === 'jailCard' || value.kind === 'choose_destination'
  }
}

function isDice(value: unknown): boolean {
  return Array.isArray(value) && value.length === 2 && value.every(die => integerIn(die, 1, 6))
}

function isEffect(value: unknown, playerCount: number): boolean {
  if (!isRecord(value) || typeof value.type !== 'string') return false
  if (value.type === 'pot') return Number.isSafeInteger(value.amount)
  if (value.type === 'auction_result' || value.type === 'bid'
    || value.type === 'auction_start' || value.type === 'pass') {
    if (!integerIn(value.index, 0, board.length - 1) || !('price' in board[value.index])) return false
    if (value.type === 'auction_result' && value.playerId === null) return value.amount === 0
    return integerIn(value.playerId, 0, playerCount - 1)
      && (value.type === 'auction_start' || value.type === 'pass' || integerIn(value.amount, BID_INCREMENT))
  }
  if (!integerIn(value.playerId, 0, playerCount - 1)) return false
  switch (value.type) {
    case 'dice':
      return isDice(value.dice)
    case 'move':
    case 'teleport':
      return integerIn(value.from, 0, board.length - 1) && integerIn(value.to, 0, board.length - 1)
        && (value.type === 'teleport' || Number.isSafeInteger(value.steps))
    case 'cash':
      return Number.isSafeInteger(value.amount)
    case 'card':
      return (value.deck === 'community_chest' || value.deck === 'chance') && typeof value.text === 'string'
    case 'buy':
    case 'build':
    case 'mortgage':
      if (!integerIn(value.index, 0, board.length - 1) || !('price' in board[value.index])) return false
      if (value.type === 'build') return integerIn(value.buildings, 0, 5)
      return value.type === 'buy' || typeof value.mortgaged === 'boolean'
    case 'jail':
      return typeof value.inJail === 'boolean'
    default:
      return value.type === 'bankrupt' || value.type === 'win'
  }
}

function isAuction(value: unknown, players: GameState['players'], current: number,
  properties: Record<string, unknown>): boolean {
  if (!isRecord(value)) return false
  const { index, highestBid, highestBidderId, bidders, turn } = value
  if (!integerIn(index, 0, board.length - 1) || !('price' in board[index]) || properties[index]
    || players[current].position !== index || players[current].bankrupt
    || !Array.isArray(bidders) || !integerIn(turn, 0, bidders.length - 1)
    || !bidders.every(id => integerIn(id, 0, players.length - 1) && !players[id].bankrupt)) return false
  // Danh sách còn lại vẫn theo thứ tự ghế sau khi loại người bỏ cuộc.
  const seats = bidders.map(id => (id - current - 1 + players.length) % players.length)
  if (seats.some((seat, i) => i > 0 && seat <= seats[i - 1])) return false
  if (highestBidderId === null) return highestBid === 0 && turn === 0
  return bidders.length > 1 && highestBidderId === bidders[(turn + bidders.length - 1) % bidders.length]
    && integerIn(highestBidderId, 0, players.length - 1)
    && integerIn(highestBid, BID_INCREMENT, players[highestBidderId].cash)
}

export function isGameState(value: unknown): value is GameState {
  if (!hasGameFields(value)) return false
  return value.trade === null || isValidTrade(value, value.trade)
}

function hasGameFields(value: unknown): value is GameState {
  if (!isRecord(value)) return false
  const {
    players, properties, currentPlayer, turnPhase, lastDice, lastCard, decks,
    randomSeed, events, winnerId, extraRoll, consecutiveDoubles, freeParkingPot, round, timeLimitMinutes,
    worthHistory,
  } = value
  if (!Array.isArray(players) || !integerIn(players.length, 2, 6)
    || !players.every((player, index) => isRecord(player) && player.id === index
      && typeof player.name === 'string'
      && (player.kind === undefined || player.kind === 'human' || player.kind === 'bot')
      && integerIn(player.cash, 0) && integerIn(player.position, 0, board.length - 1)
      && typeof player.inJail === 'boolean' && typeof player.bankrupt === 'boolean'
      && integerIn(player.jailTurns, 0, 3) && integerIn(player.jailCards, 0))
    || !players.some(player => !player.bankrupt)) return false

  return integerIn(currentPlayer, 0, players.length - 1)
    && integerIn(value.actionId, 0)
    && Array.isArray(value.effects) && value.effects.every(effect => isEffect(effect, players.length))
    && (turnPhase === 'ROLL' || turnPhase === 'BUY' || turnPhase === 'END'
      || turnPhase === 'AUCTION' || turnPhase === 'FINISHED' || turnPhase === 'AWAITING_TILE_SELECTION')
    && (turnPhase === 'FINISHED' ? integerIn(winnerId, 0, players.length - 1) : winnerId === null)
    && (turnPhase === 'FINISHED'
      ? ['lastStanding', 'target', 'time', 'early'].includes(value.endReason as string)
      : value.endReason === null)
    && typeof extraRoll === 'boolean' && integerIn(consecutiveDoubles, 0, 2)
    && integerIn(round, 1) && (timeLimitMinutes === null || integerIn(timeLimitMinutes, 1))
    && Array.isArray(worthHistory) && worthHistory.length <= round + 1
    && worthHistory.every(worth => Array.isArray(worth) && worth.length === players.length
      && worth.every(amount => integerIn(amount, 0)))
    && integerIn(randomSeed, 0, 0xffffffff) && integerIn(freeParkingPot, 0)
    && (lastDice === null || isDice(lastDice))
    && (lastCard === null || (isRecord(lastCard)
      && (lastCard.deck === 'chance' || lastCard.deck === 'community_chest') && isCard(lastCard.card)))
    && isRecord(decks) && [decks.community_chest, decks.chance].every(deck => Array.isArray(deck) && deck.every(isCard))
    && Array.isArray(events) && events.every(event => typeof event === 'string')
    && isRecord(properties)
    && (turnPhase === 'AUCTION' ? isAuction(value.auction, players, currentPlayer, properties) : value.auction === null)
    && Object.entries(properties).every(([index, asset]) => {
      const space = board[Number(index)]
      return space && String(space.index) === index && 'price' in space && isRecord(asset)
        && integerIn(asset.ownerId, 0, players.length - 1)
        && integerIn(asset.buildings, 0, space.type === 'property' ? 5 : 0)
        && typeof asset.mortgaged === 'boolean'
    })
}

function migrateSession(value: unknown): unknown {
  if (!isRecord(value) || !isRecord(value.game)) return value
  let { version, game } = value
  if (version === 1) [version, game] = [2, { ...game, actionId: 0, effects: [] }]
  if (version === 2) [version, game] = [4, { ...game, auction: null, trade: null }]
  if (version === 3) [version, game] = [4, { ...game, trade: null }]
  // Ván cũ chưa đếm vòng nên bắt đầu lại từ vòng 1.
  if (version === 4) [version, game] = [5, { ...game, round: 1, timeLimitMinutes: null }]
  // Ván cũ không có lịch sử tài sản nên biểu đồ chỉ có các vòng chơi sau khi nâng cấp.
  if (version === 5) [version, game] = [6, { ...game, worthHistory: [] }]
  // Ván cũ chưa lưu lý do kết thúc nên suy ra từ trạng thái ván.
  if (version === 6) [version, game] = [7, { ...game, endReason: game.turnPhase === 'FINISHED' ? inferEndReason(game as unknown as GameState) : null }]
  return { ...value, version, game }
}

export function loadSession(storage?: Pick<Storage, 'getItem'>): Session | null {
  try {
    const raw = (storage ?? window.localStorage).getItem(storageKey)
    if (raw === null) return null
    const value = migrateSession(JSON.parse(raw))
    if (!isRecord(value) || value.version !== saveVersion || !isGameState(value.game)
      || !Array.isArray(value.tokenColors) || value.tokenColors.length !== value.game.players.length
      || !value.tokenColors.every(color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color))) return null

    const { elapsedMs } = value
    return {
      game: value.game, tokenColors: value.tokenColors,
      ...(integerIn(elapsedMs, 0) ? { elapsedMs } : {}),
    }
  } catch {
    return null
  }
}

export function saveSession(session: Session, storage?: Pick<Storage, 'setItem'>): boolean {
  try {
    const target = storage ?? window.localStorage
    target.setItem(storageKey, JSON.stringify({ version: saveVersion, ...session }))
    return true
  } catch {
    return false
  }
}
