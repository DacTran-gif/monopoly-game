import { useId, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { flushSync } from 'react-dom'
import {
  ArrowBigLeft, Building2, CircleHelp, CircleParking,
  ZoomIn, ZoomOut, House, Landmark, LockKeyhole, PackageOpen, Waves, X,
} from 'lucide-react'
import { board, START_SALARY } from '../data/boardData'
import { rentTable } from '../engine/gameEngine'
import type { BoardSpace, Color, GameAction, GameState } from '../engine/types'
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

  const dialog = useRef<HTMLDialogElement>(null)
  const detailsTitle = useId()
  const [selectedIndex, setSelectedIndex] = useState(0)
  const selectedSpace = board[selectedIndex]
  const selectedOwnership = game.properties[selectedIndex]
  const selectedPlayers = game.players.filter(player => !player.bankrupt && positions[player.id] === selectedIndex)
  const rent = rentTable(selectedSpace, game)
  const selectedAmount = spaceAmount(selectedSpace)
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
              const owner = game.properties[space.index]
              const amount = spaceAmount(space)
              const players = game.players.filter(player => !player.bankrupt && positions[player.id] === space.index)
              const moving = players.find(player => motion[player.id])
              const active = !activePlayer.bankrupt && positions[activePlayer.id] === space.index
              const blockedDestination = selectingDestination && active
              const buildings = owner?.buildings ?? 0
              const hotel = buildings === 5
              const Icon = space.type === 'property' ? undefined : spaceIcons[space.type]
              const color = space.type === 'property' ? landColors[space.color] : undefined
              const label = [
                selectingDestination && !active ? `Bay tới ${space.name}` : space.name,
                blockedDestination ? 'Không thể chọn ô này vì bạn đang đứng tại đây' : '',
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
          {rent && (
            <>
              <table className="rent-table">
                <caption>Bảng tiền thuê</caption>
                <tbody>
                  {rent.rows.map(({ label, amount }, index) => (
                    <tr key={label} aria-current={index === rent.activeIndex ? 'true' : undefined}>
                      <th scope="row">{label}</th>
                      <td>{selectedSpace.type === 'company' && 'Tổng xúc xắc × '}{formatMoney(amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rent.houseCost !== undefined && (
                <>
                  <p className="rent-note">Đủ bộ màu và chưa xây: tiền thuê đất trống × 1,5</p>
                  <p>Giá xây mỗi nhà <strong>{formatMoney(rent.houseCost)}</strong></p>
                </>
              )}
              <p>Giá thế chấp <strong>{formatMoney(rent.mortgageValue)}</strong></p>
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
