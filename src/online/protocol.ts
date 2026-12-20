import { actingPlayerId, applyAction, initGame } from '../engine/gameEngine'
import type { GameAction } from '../engine/types'
import { isGameState, type Session } from '../savedGame'
import type { Member, Seat } from './room'

export type ActionMessage = { clientId: string; action: GameAction }
export type StateMessage = Session & { hostId: string }

export function initialSession(seats: Seat[], seed: number): Session {
  return {
    game: initGame(seats.map(s => s.name), seed, seats.map(s => s.bot ? 'bot' : 'human')),
    tokenColors: seats.map(s => s.color),
  }
}

export function hostPresent(seats: Seat[], members: Member[]) {
  return members.some(member => member.host && member.id === seats[0]?.id)
}

export function canAct(session: Session, seats: Seat[], clientId: string) {
  const actor = seats[actingPlayerId(session.game)]
  return session.game.winnerId === null && !!actor && actor.id === clientId && !actor.bot
}

export function guestAction(session: Session, seats: Seat[], clientId: string, action: GameAction): ActionMessage | undefined {
  if (canAct(session, seats, clientId)) return { clientId, action }
}

function validAction(action: GameAction) {
  if (!action || typeof action !== 'object') return false
  switch (action.kind) {
    case 'roll': case 'buy': case 'endTurn': case 'payJailFine': case 'useJailCard':
    case 'passBid': case 'acceptTrade': case 'rejectTrade':
      return true
    case 'build': case 'sell': case 'mortgage': case 'unmortgage': case 'selectTile':
      return Number.isSafeInteger(action.index)
    case 'placeBid': return Number.isSafeInteger(action.amount)
    case 'proposeTrade': return !!action.offer && typeof action.offer === 'object'
    default: return false
  }
}

function transition(session: Session, action: GameAction): Session {
  if (!validAction(action)) return session
  const game = applyAction(session.game, action)
  return game === session.game ? session : { ...session, game }
}

export function hostAction(session: Session, seats: Seat[], message: ActionMessage): Session {
  if (!message || !canAct(session, seats, message.clientId)) return session
  return transition(session, message.action)
}

export function hostBotAction(session: Session, seats: Seat[], action: GameAction): Session {
  return seats[actingPlayerId(session.game)]?.bot ? transition(session, action) : session
}

export function stateMessage(session: Session, hostId: string): StateMessage {
  return { hostId, game: session.game, tokenColors: session.tokenColors }
}

export function guestState(previous: Session | null, seats: Seat[], payload: StateMessage): Session | null {
  if (!payload || payload.hostId !== seats[0]?.id || !isGameState(payload.game)) return previous
  const { game, tokenColors } = payload
  if (previous && game.actionId <= previous.game.actionId) return previous
  if (!Array.isArray(tokenColors) || tokenColors.length !== seats.length || game.players.length !== seats.length
    || seats.some((s, i) => s.color !== tokenColors[i] || s.name !== game.players[i].name
      || s.bot !== (game.players[i].kind === 'bot'))) return previous
  return { game, tokenColors }
}
