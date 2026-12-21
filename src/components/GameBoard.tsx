import type { GameAction, GameEffect, GameState } from '../engine/types'
import { Board3D } from './board3d/Board3D'

type Props = {
  game: GameState
  tokenColors: readonly string[]
  positions: readonly number[]
  playing: boolean
  locked?: boolean
  onAction: (action: GameAction) => void
  currentEffect: GameEffect | null
}

export function GameBoard({ game, tokenColors, positions, playing, locked = playing, onAction, currentEffect }: Props) {
  const player = game.players[game.winnerId ?? game.currentPlayer]

  return (
    <div className="board-area">
      <div className="board-status" role="status" aria-atomic="true">
        <small>{game.winnerId === null ? 'ĐANG TỚI LƯỢT' : 'NGƯỜI CHIẾN THẮNG'}</small>
        <strong><i aria-hidden="true" style={{ backgroundColor: tokenColors[player.id] }} />{player.name}</strong>
        <p>{game.events.at(-1) ?? 'Sẵn sàng tung xúc xắc.'}</p>
      </div>
      <Board3D game={game} tokenColors={tokenColors} positions={positions} playing={locked} currentEffect={currentEffect}
        onSelectTile={index => onAction({ kind: 'selectTile', index })} />
    </div>
  )
}
