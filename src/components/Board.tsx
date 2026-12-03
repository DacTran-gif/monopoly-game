import { useId, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { flushSync } from 'react-dom'
import {
  ArrowBigLeft, Building2, CircleHelp, CircleParking,
  House, Landmark, LockKeyhole, PackageOpen, Waves, X,
} from 'lucide-react'
import { board, START_SALARY } from '../data/boardData'
import type { BoardSpace, Color, GameState } from '../engine/types'
import { formatMoney } from './money'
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

const spaceIcons = {
  go: ArrowBigLeft,
  jail: LockKeyhole,
  free_parking: CircleParking,
  go_to_jail: LockKeyhole,
  beach: Waves,
  company: Building2,
  tax: Landmark,
  chance: CircleHelp,
  community_chest: PackageOpen,
}

function spaceAmount(space: BoardSpace) {
  if ('price' in space) return space.price
  if (space.type === 'tax') return space.amount
  if (space.type === 'go') return START_SALARY
}

function tilePosition(index: number) {
  if (index <= 10) return { gridRow: 11, gridColumn: 11 - index }
  if (index <= 20) return { gridRow: 21 - index, gridColumn: 1 }
  if (index <= 30) return { gridRow: 1, gridColumn: index - 19 }
  return { gridRow: index - 29, gridColumn: 11 }
}

type BoardProps = {
  game: GameState
  tokenColors: readonly string[]
  onSelectTile: (tileId: number) => void
  children: ReactNode
}

export function Board({ game, tokenColors, onSelectTile, children }: BoardProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const detailsTitle = useId()
  const [selectedIndex, setSelectedIndex] = useState(0)
  const selectedSpace = board[selectedIndex]
  const selectedOwnership = game.properties[selectedIndex]
  const selectedPlayers = game.players.filter(player => !player.bankrupt && player.position === selectedIndex)
  const selectedAmount = spaceAmount(selectedSpace)
  const activePlayer = game.players[game.currentPlayer]
  const selectingDestination = game.turnPhase === 'AWAITING_TILE_SELECTION' && activePlayer.kind !== 'bot'

  return (
    <section className="game-board-frame" aria-label={selectingDestination ? 'Chọn ô đích trên bàn cờ' : 'Bàn cờ'}>
      <div className="game-board" data-selecting-destination={selectingDestination || undefined}>
        {board.map(space => {
          const owner = game.properties[space.index]
          const amount = spaceAmount(space)
          const players = game.players.filter(player => !player.bankrupt && player.position === space.index)
          const active = !activePlayer.bankrupt && activePlayer.position === space.index
          const buildings = owner?.buildings ?? 0
          const hotel = buildings === 5
          const Icon = space.type === 'property' ? undefined : spaceIcons[space.type]
          const color = space.type === 'property' ? landColors[space.color] : undefined
          const label = [
            selectingDestination ? `Bay tới ${space.name}` : space.name,
            amount === undefined ? '' : formatMoney(amount),
            owner ? `Chủ sở hữu ${game.players[owner.ownerId].name}` : '',
            owner?.mortgaged ? 'Đang thế chấp' : '',
            hotel ? 'Khách sạn' : buildings > 0 ? `${buildings} nhà` : '',
            players.length > 0 ? `Có ${players.map(player => player.name).join(', ')}` : '',
          ].filter(Boolean).join(' · ')

          return (
            <button
              type="button"
              key={space.index}
              className="board-tile"
              data-kind={space.type}
              data-owned={Boolean(owner)}
              data-mortgaged={owner?.mortgaged || undefined}
              data-stacked={players.length > 4 || undefined}
              aria-current={active ? 'location' : undefined}
              aria-label={label}
              aria-haspopup={selectingDestination ? undefined : 'dialog'}
              style={{
                ...tilePosition(space.index),
                '--tile-color': color,
                '--owner-color': owner ? tokenColors[owner.ownerId] : undefined,
              } as CSSProperties}
              onClick={() => {
                if (selectingDestination) {
                  onSelectTile(space.index)
                  return
                }
                flushSync(() => setSelectedIndex(space.index))
                dialog.current?.showModal()
              }}
            >
              <span className="board-tile-feature" aria-hidden="true">
                {Icon && <Icon />}
                {hotel && <span className="board-hotel"><Building2 /></span>}
                {!hotel && buildings > 0 && Array.from({ length: buildings }, (_, index) => <House key={index} />)}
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
                      className="board-token"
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

      <dialog
        className="board-tile-dialog"
        aria-labelledby={detailsTitle}
        ref={dialog}
        onClick={event => {
          if (event.target === event.currentTarget) event.currentTarget.close()
        }}
      >
        <div className="board-tile-dialog-inner">
          <div className="board-tile-dialog-heading">
            <h2 id={detailsTitle}>{selectedSpace.name}</h2>
            <button type="button" aria-label="Đóng thông tin ô" onClick={() => dialog.current?.close()}>
              <X size={20} />
            </button>
          </div>
          {selectedAmount !== undefined && (
            <p>
              {selectedSpace.type === 'tax' ? 'Tiền thuế' : selectedSpace.type === 'go' ? 'Tiền qua hoặc đến Xuất Phát' : 'Giá mua'}{' '}
              <strong>{formatMoney(selectedAmount)}</strong>
            </p>
          )}
          {'price' in selectedSpace && (
            <>
              <p>Chủ sở hữu <strong>{selectedOwnership ? game.players[selectedOwnership.ownerId].name : 'Chưa có'}</strong></p>
              {selectedOwnership?.mortgaged && <p>Đang thế chấp</p>}
              {selectedSpace.type === 'property' && (
                <p>Công trình <strong>
                  {selectedOwnership?.buildings === 5 ? '1 khách sạn' : `${selectedOwnership?.buildings ?? 0} nhà`}
                </strong></p>
              )}
            </>
          )}
          {selectedPlayers.length > 0 && (
            <p>Quân cờ <strong>{selectedPlayers.map(player => player.name).join(', ')}</strong></p>
          )}
        </div>
      </dialog>
    </section>
  )
}
