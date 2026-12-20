import { useState } from 'react'
import { BoardTileDialog, tilePosition, tileInfo } from './BoardTileDialog'
import type { CSSProperties, ReactNode } from 'react'
import { spaceIcons } from './spaceIcons'
import { Building2, ZoomIn, ZoomOut, House } from 'lucide-react'
import { board } from '../data/boardData'
import type { Color, GameAction, GameState } from '../engine/types'
import { formatMoney } from '../shared/money'
import './board.css'

const landColors: Record<Color, string> = {
  brown: '#9c6149',
  light_blue: '#7cbdd1',
  pink: '#cc799c',
  orange: '#da8d45',
  red: '#bd594f',
  yellow: '#d4b34b',
  green: '#658d62',
  dark_blue: '#526eac',
}

type BoardProps = {
  positions: readonly number[]
  playing: boolean
  game: GameState
  tokenColors: readonly string[]
  onAction: (action: GameAction) => void
  children: ReactNode
}

export function Board({ game, positions, playing, tokenColors, onAction, children }: BoardProps) {
  const [zoomed, setZoomed] = useState(false)
  const [previous, setPrevious] = useState(positions)
  const [motion, setMotion] = useState<Record<number, string>>({})

  if (positions.some((position, id) => position !== previous[id])) {
    const next: Record<number, string> = {}
    positions.forEach((to, id) => {
      const from = previous[id]
      if (from === to) return
      // Teleport có thời lượng 0 nên có thể không xuất hiện trong currentEffect.
      const teleported = game.effects.some(effect =>
        effect.type === 'teleport' && effect.playerId === id && effect.from === from && effect.to === to,
      )
      next[id] = teleported ? 'token-fade' : 'token-hop'
    })
    setPrevious(positions)
    setMotion(next)
  }

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const activePlayer = game.players[game.currentPlayer]
  const selectingDestination = game.turnPhase === 'AWAITING_TILE_SELECTION' && activePlayer.kind !== 'bot'

  return (
    <section className="game-board-frame" aria-label={selectingDestination ? 'Chọn ô đích trên bàn cờ' : 'Bàn cờ'}>
      <button type="button" className="board-zoom button-secondary"
        onClick={() => setZoomed(value => !value)}>
        {zoomed ? <ZoomOut size={18} aria-hidden="true" /> : <ZoomIn size={18} aria-hidden="true" />}
        {zoomed ? 'Thu nhỏ bàn cờ' : 'Phóng to bàn cờ'}
      </button>
      <div className="board-viewport" data-zoomed={zoomed}
        ref={viewport => {
          if (!viewport || viewport.scrollWidth <= viewport.clientWidth) return
          const location = `${zoomed}-${positions[activePlayer.id]}`
          if (viewport.dataset.location === location) return
          const tile = viewport.querySelector('[aria-current="location"]')
          if (!tile) return
          viewport.dataset.location = location
          const frame = viewport.getBoundingClientRect()
          const cell = tile.getBoundingClientRect()
          viewport.scrollBy({
            left: cell.left + cell.width / 2 - frame.left - frame.width / 2,
            top: cell.top + cell.height / 2 - frame.top - frame.height / 2,
          })
        }}>
        <div className="board-surface">
          <div className="game-board" data-selecting-destination={selectingDestination || undefined}>
            {board.map(space => {
              const { owner, amount, players, active, blockedDestination, buildings, hotel, label } =
                tileInfo(game, positions, space, selectingDestination)
              const moving = players.find(player => motion[player.id])
              const Icon = space.type === 'property' ? undefined : spaceIcons[space.type]
              const color = space.type === 'property' ? landColors[space.color] : undefined

              return (
                <button
                  type="button"
                  key={space.index}
                  className="board-tile"
                  data-moving={moving ? true : undefined}
                  data-kind={space.type}
                  data-owned={Boolean(owner)}
                  data-mortgaged={owner?.mortgaged || undefined}
                  data-stacked={players.length > 4 || undefined}
                  aria-current={active ? 'location' : undefined}
                  disabled={blockedDestination || (playing && selectingDestination)}
                  aria-label={label}
                  aria-haspopup={selectingDestination ? undefined : 'dialog'}
                  style={{
                    ...tilePosition(space.index),
                    '--moving-color': moving && tokenColors[moving.id],
                    '--tile-color': color,
                    '--owner-color': owner ? tokenColors[owner.ownerId] : undefined,
                  } as CSSProperties}
                  onClick={() => {
                    if (selectingDestination) {
                      onAction({ kind: 'selectTile', index: space.index })
                      return
                    }
                    setSelectedIndex(space.index)
                  }}
                >
                  <span className="board-tile-feature" aria-hidden="true">
                    {Icon && <Icon aria-hidden="true" />}
                    {hotel && <span className="board-hotel"><Building2 aria-hidden="true" /></span>}
                    {!hotel && buildings > 0 && Array.from({ length: buildings }, (_, index) => <House aria-hidden="true" key={index} />)}
                  </span>
                  <span className="board-tile-name">{space.name}</span>
                  {amount !== undefined && (
                    <span className="board-tile-amount" aria-hidden="true">
                      {space.type === 'go' && '+'}{formatMoney(amount, true)}
                    </span>
                  )}
                  {players.length > 0 && (
                    <span className="board-tokens" aria-hidden="true">
                      {players.map(player => (
                        <span
                          key={player.id}
                          className={motion[player.id] ? `board-token ${motion[player.id]}` : 'board-token'}
                          onAnimationEnd={() => setMotion(current => {
                            const next = { ...current }
                            delete next[player.id]
                            return next
                          })}
                          data-active={player.id === activePlayer.id}
                          style={{ '--token-color': tokenColors[player.id] } as CSSProperties}
                        >
                          {player.id + 1}
                        </span>
                      ))}
                    </span>
                  )}
                </button>
              )
            })}
            <div className="board-center">{children}</div>
          </div>
        </div>
      </div>

      {selectedIndex !== null && <BoardTileDialog game={game} positions={positions}
        selectedIndex={selectedIndex} onClose={() => setSelectedIndex(null)} />}
    </section>
  )
}
