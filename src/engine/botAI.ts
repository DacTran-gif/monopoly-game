import { board, FREE_PARKING_POSITION, START_SALARY } from '../data/boardData'
import {
  buildHouse, buyProperty, endTurn, rollDiceAndMove, selectTargetTile, useJailCard,
} from './gameEngine'
import type { GameState, Player } from './types'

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

export function getBotAction(state: GameState): ((state: GameState) => GameState) | undefined {
  const player = state.players[state.currentPlayer]
  const { turnPhase } = state
  if (player.kind !== 'bot' || turnPhase === 'FINISHED') return
  if (player.bankrupt) return turnPhase === 'END' ? endTurn : undefined

  if (turnPhase === 'ROLL') {
    if (player.inJail && player.jailCards > 0) return useJailCard
    return rollDiceAndMove
  }

  if (turnPhase === 'AWAITING_TILE_SELECTION') {
    const destination = chooseDestination(state, player)
    return next => selectTargetTile(next, destination)
  }

  const landedSpace = board[player.position]
  if (turnPhase === 'BUY' && 'price' in landedSpace && !state.properties[landedSpace.index]
    && player.cash - landedSpace.price > cashReserve) return buyProperty

  const buildOn = [landedSpace, ...board.filter(space => space !== landedSpace)].find(space => (
    space.type === 'property'
    && state.properties[space.index]?.ownerId === player.id
    && player.cash - space.houseCost > cashReserve
    && buildHouse(state, space.index) !== state
  ))
  if (buildOn) return next => buildHouse(next, buildOn.index)

  return endTurn
}
