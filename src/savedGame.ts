import { board } from './data/boardData'
import type { GameState } from './engine/types'

const storageKey = 'monopoly_game_save_1b_v1'
const saveVersion = 1

export interface Session {
  game: GameState
  tokenColors: string[]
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

function isGameState(value: unknown): value is GameState {
  if (!isRecord(value)) return false
  const {
    players, properties, currentPlayer, turnPhase, lastDice, lastCard, decks,
    randomSeed, events, winnerId, extraRoll, consecutiveDoubles, freeParkingPot,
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
    && (turnPhase === 'ROLL' || turnPhase === 'BUY' || turnPhase === 'END'
      || turnPhase === 'FINISHED' || turnPhase === 'AWAITING_TILE_SELECTION')
    && (turnPhase === 'FINISHED' ? integerIn(winnerId, 0, players.length - 1) : winnerId === null)
    && typeof extraRoll === 'boolean' && integerIn(consecutiveDoubles, 0, 2)
    && integerIn(randomSeed, 0, 0xffffffff) && integerIn(freeParkingPot, 0)
    && (lastDice === null || (Array.isArray(lastDice) && lastDice.length === 2
      && lastDice.every(die => integerIn(die, 1, 6))))
    && (lastCard === null || (isRecord(lastCard)
      && (lastCard.deck === 'chance' || lastCard.deck === 'community_chest') && isCard(lastCard.card)))
    && isRecord(decks) && [decks.community_chest, decks.chance].every(deck => Array.isArray(deck) && deck.every(isCard))
    && Array.isArray(events) && events.every(event => typeof event === 'string')
    && isRecord(properties) && Object.entries(properties).every(([index, asset]) => {
      const space = board[Number(index)]
      return space && String(space.index) === index && 'price' in space && isRecord(asset)
        && integerIn(asset.ownerId, 0, players.length - 1)
        && integerIn(asset.buildings, 0, space.type === 'property' ? 5 : 0)
        && typeof asset.mortgaged === 'boolean'
    })
}

export function loadSession(storage?: Pick<Storage, 'getItem'>): Session | null {
  try {
    const raw = (storage ?? window.localStorage).getItem(storageKey)
    if (raw === null) return null
    const value: unknown = JSON.parse(raw)
    if (!isRecord(value) || value.version !== saveVersion || !isGameState(value.game)
      || !Array.isArray(value.tokenColors) || value.tokenColors.length !== value.game.players.length
      || !value.tokenColors.every(color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color))) return null

    return { game: value.game, tokenColors: value.tokenColors }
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
