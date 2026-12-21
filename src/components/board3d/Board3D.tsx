import { useLayoutEffect, useRef, useState } from 'react'
import { CircleHelp, PackageOpen } from 'lucide-react'
import { BoardCamera } from './BoardCamera'
import { Tile3D } from './Tile3D'
import { board } from '../../data/boardData'
import { Pawn3D } from './Pawn3D'
import { CardOverlay } from './CardOverlay'
import type { GameEffect, GameState } from '../../engine/types'
import { formatMoney } from '../../shared/money'
import { characterOf } from '../../shared/characters'
import { BoardTileDialog, tileInfo } from '../BoardTileDialog'
import { shade } from './geometry'
import './board3d.css'

const pips = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]]
function Cube({ value }: { value: number }) {
  const [front, right] = [
    [0, 0],
    [2, 3],
    [3, 1],
    [1, 2],
    [2, 1],
    [1, 3],
    [3, 2],
  ][value]
  return (
    <div className="b3-cube" role="img" aria-label={`Xúc xắc ${value}`}>
      {[value, front, right, 7 - front, 7 - right, 7 - value].map((side, i) => (
        <span key={i} data-side={side}>
          {pips[side].map((p) => (
            <i key={p} style={{ gridArea: `${1 + Math.floor(p / 3)} / ${1 + (p % 3)}` }} />
          ))}
        </span>
      ))}
    </div>
  )
}

function Center({ game, effect }: { game: GameState; effect?: GameEffect | null }) {
  const rolling = effect?.type === 'dice'
  const [a, b] = rolling ? effect.dice : (game.lastDice ?? [1, 1])
  return (
    <div className="b3-center" data-rolling={rolling || undefined}>
      <div className="b3-title">
        Cờ Tỷ Phú<small>VIỆT NAM</small>
      </div>
      <div className="b3-deck">
        <CircleHelp aria-hidden="true" />
        Cơ Hội
      </div>
      <div className="b3-deck b3-chest">
        <PackageOpen aria-hidden="true" />
        Khí Vận
      </div>
      <div className="b3-pot">Quỹ Bãi Đỗ Xe · {formatMoney(game.freeParkingPot, true)}</div>
      <Cube value={a} />
      <Cube value={b} />
    </div>
  )
}

const sides = [0, -0.3, -0.4, -0.15].map((k, i) => {
  const tone = (offset: number) => shade('#7a5c34', k + offset)
  return (
    <div
      className="b3-side"
      key={i}
      style={{
        background: `linear-gradient(${i < 2 ? 'to bottom' : 'to right'},${tone(0.12)},${tone(0)} 40%,${tone(-0.18)})`,
      }}
    />
  )
})

type Props = {
  game: GameState
  tokenColors: readonly string[]
  positions?: readonly number[]
  currentEffect?: GameEffect | null
  playing?: boolean
  onSelectTile: (index: number) => void
}

export function Board3D({
  game,
  tokenColors,
  positions = game.players.map((p) => p.position),
  playing = false,
  currentEffect,
  onSelectTile,
}: Props) {
  const frame = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      // Chừa chỗ cho cạnh gần mở rộng theo phối cảnh.
      setSize(Math.min(680, entry.contentRect.width * 0.88))
    })
    observer.observe(frame.current!)
    return () => observer.disconnect()
  }, [])
  const choosing =
    game.turnPhase === 'AWAITING_TILE_SELECTION' && game.players[game.currentPlayer].kind !== 'bot'
  return (
    <section className="b3-frame" data-compact={size < 420 || undefined} ref={frame} aria-label={choosing ? 'Chọn ô đích trên bàn cờ' : 'Bàn cờ'}>
      <BoardCamera size={size}>
        {sides}
        <div className="b3-shadow" />
        <div
          className="b3-grid"
          onClick={(event) => {
            const button = (event.target as Element).closest<HTMLButtonElement>('button[data-index]')
            if (!button || button.disabled) return
            const index = Number(button.dataset.index)
            if (choosing) onSelectTile(index)
            else setSelected(index)
          }}
          data-choosing={choosing || undefined}
        >
          {board.map((space) => {
            const { owner, label, active, blockedDestination } = tileInfo(game, positions, space, choosing)
            return (
              <Tile3D
                key={space.index}
                index={space.index}
                size={size}
                ownerId={owner?.ownerId}
                buildings={owner?.buildings ?? 0}
                mortgaged={!!owner?.mortgaged}
                ink={owner && tokenColors[owner.ownerId]}
                label={label}
                active={active}
                choosing={choosing}
                disabled={blockedDestination || (playing && choosing)}
              />
            )
          })}
          <Center game={game} effect={currentEffect} />
          {size > 12 &&
            game.players.map((player) => {
              if (player.bankrupt) return null
              const id = player.id
              const index = positions[id]
              const occupants = (at: number) =>
                game.players.filter((p) => !p.bankrupt && (p.id === id || positions[p.id] === at))
              function piece(at: number, motion?: 'leave' | 'arrive' | 'hop') {
                const group = occupants(at)
                return (
                  <Pawn3D
                    key={id + '-' + at}
                    index={at}
                    unit={(size - 12) / 12.2}
                    slot={group.findIndex((p) => p.id === id)}
                    count={group.length}
                    color={tokenColors[id]}
                    emoji={characterOf(tokenColors[id])?.emoji}
                    name={game.currentPlayer === id ? player.name : undefined}
                    motion={motion}
                  />
                )
              }
              if (
                currentEffect?.type === 'teleport' &&
                currentEffect.playerId === id &&
                currentEffect.from !== index
              ) {
                return [piece(currentEffect.from, 'leave'), piece(index, 'arrive')]
              }
              return piece(
                index,
                currentEffect?.type === 'move' && currentEffect.playerId === id ? 'hop' : undefined,
              )
            })}
        </div>
      </BoardCamera>
      <CardOverlay game={game} effect={currentEffect} />
      {selected !== null && (
        <BoardTileDialog
          game={game}
          positions={positions}
          selectedIndex={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  )
}
