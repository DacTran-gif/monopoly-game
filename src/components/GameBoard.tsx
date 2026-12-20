import { createContext, useContext } from 'react'
import type { GameAction, GameEffect, GameState } from '../engine/types'
import type { MoneyChange } from '../animation/useEffectPlayer'
import { Board } from './Board'
import { BoardCenter } from './BoardCenter'
import { Board3D } from './board3d/Board3D'

export type BoardMode = '3D' | 'Phẳng'
export const BoardModeContext = createContext<BoardMode>('3D')

type Props = {
  game: GameState
  tokenColors: readonly string[]
  positions: readonly number[]
  playing: boolean
  locked?: boolean
  onAction: (action: GameAction) => void
  changes: readonly MoneyChange[]
  pot: number
  currentEffect: GameEffect | null
}

export function GameBoard({
  game, tokenColors, positions, playing, locked = playing, onAction, changes, pot, currentEffect,
}: Props) {
  const mode = useContext(BoardModeContext)
  const player = game.players[game.winnerId ?? game.currentPlayer]
  const shared = { game, tokenColors, positions, playing: locked }

  return (
    <div className="board-area">
      <div className="board-status" role="status" aria-atomic="true">
        <small>{game.winnerId === null ? 'ĐANG TỚI LƯỢT' : 'NGƯỜI CHIẾN THẮNG'}</small>
        <strong><i aria-hidden="true" style={{ backgroundColor: tokenColors[player.id] }} />{player.name}</strong>
        <p>{game.events.at(-1) ?? 'Sẵn sàng tung xúc xắc.'}</p>
      </div>
      {mode === '3D' ? (
        <Board3D {...shared} currentEffect={currentEffect}
          onSelectTile={index => onAction({ kind: 'selectTile', index })} />
      ) : (
        <Board {...shared} onAction={onAction}>
          <BoardCenter game={game} changes={changes} pot={pot} currentEffect={currentEffect} playing={playing} />
        </Board>
      )}
    </div>
  )
}
