import { useId, useLayoutEffect, useRef } from 'react'
import { X } from 'lucide-react'
import type { BoardSpace, GameState } from '../engine/types'
import { board, START_SALARY } from '../data/boardData'
import { rentTable } from '../engine/gameEngine'
import { formatMoney } from '../shared/money'
import { tileNote } from './tileNotes'
import './tile-dialog.css'

export function spaceAmount(space: BoardSpace) {
  if ('price' in space) return space.price
  if (space.type === 'tax') return space.amount
  if (space.type === 'go') return START_SALARY
}

export function tilePosition(index: number) {
  if (index <= 10) return { gridRow: 11, gridColumn: 11 - index }
  if (index <= 20) return { gridRow: 21 - index, gridColumn: 1 }
  if (index <= 30) return { gridRow: 1, gridColumn: index - 19 }
  return { gridRow: index - 29, gridColumn: 11 }
}

export function tileInfo(
  game: GameState,
  positions: readonly number[],
  space: BoardSpace,
  selectingDestination: boolean,
) {
  const activePlayer = game.players[game.currentPlayer]
  const owner = game.properties[space.index]
  const amount = spaceAmount(space)
  const players = game.players.filter((player) => !player.bankrupt && positions[player.id] === space.index)
  const active = !activePlayer.bankrupt && positions[activePlayer.id] === space.index
  const blockedDestination = selectingDestination && active
  const buildings = owner?.buildings ?? 0
  const hotel = buildings === 5
  const label = [
    selectingDestination && !active ? `Bay tới ${space.name}` : space.name,
    blockedDestination ? 'Không thể chọn ô này vì bạn đang đứng tại đây' : '',
    amount === undefined ? '' : formatMoney(amount),
    owner ? `Chủ sở hữu ${game.players[owner.ownerId].name}` : '',
    owner?.mortgaged ? 'Đang thế chấp' : '',
    hotel ? 'Khách sạn' : buildings > 0 ? `${buildings} nhà` : '',
    players.length > 0 ? `Có ${players.map((player) => player.name).join(', ')}` : '',
  ]
    .filter(Boolean)
    .join(' · ')

  return { owner, amount, players, active, blockedDestination, buildings, hotel, label }
}

type Props = {
  game: GameState
  positions: readonly number[]
  selectedIndex: number
  onClose: () => void
}

export function BoardTileDialog({ game, positions, selectedIndex, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const detailsTitle = useId()
  const selectedSpace = board[selectedIndex]
  const selectedOwnership = game.properties[selectedIndex]
  const selectedPlayers = game.players.filter(
    (player) => !player.bankrupt && positions[player.id] === selectedIndex,
  )
  const rent = rentTable(selectedSpace, game)
  const selectedAmount = spaceAmount(selectedSpace)
  useLayoutEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog
      onClose={onClose}
      className="board-tile-dialog"
      aria-labelledby={detailsTitle}
      ref={dialog}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
    >
      <div className="board-tile-dialog-inner">
        <div className="board-tile-dialog-heading">
          <h2 id={detailsTitle}>{selectedSpace.name}</h2>
          <button type="button" aria-label="Đóng thông tin ô" onClick={() => dialog.current?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {tileNote(selectedSpace, game) && <p className="tile-note">{tileNote(selectedSpace, game)}</p>}
        {selectedAmount !== undefined && selectedSpace.type !== 'go' && (
          <p>
            {selectedSpace.type === 'tax' ? 'Tiền thuế' : 'Giá mua'}{' '}
            <strong>{formatMoney(selectedAmount)}</strong>
          </p>
        )}
        {'price' in selectedSpace && (
          <>
            <p>
              Chủ sở hữu{' '}
              <strong>{selectedOwnership ? game.players[selectedOwnership.ownerId].name : 'Chưa có'}</strong>
            </p>
            {selectedOwnership?.mortgaged && <p>Đang thế chấp</p>}
            {selectedSpace.type === 'property' && (
              <p>
                Công trình{' '}
                <strong>
                  {selectedOwnership?.buildings === 5
                    ? '1 khách sạn'
                    : `${selectedOwnership?.buildings ?? 0} nhà`}
                </strong>
              </p>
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
                    <td>
                      {selectedSpace.type === 'company' && 'Tổng xúc xắc × '}
                      {formatMoney(amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rent.houseCost !== undefined && (
              <>
                <p className="rent-note">Đủ bộ màu và chưa xây: tiền thuê đất trống × 1,5</p>
                <p>
                  Giá xây mỗi nhà <strong>{formatMoney(rent.houseCost)}</strong>
                </p>
              </>
            )}
            <p>
              Giá thế chấp <strong>{formatMoney(rent.mortgageValue)}</strong>
            </p>
          </>
        )}
        {selectedPlayers.length > 0 && (
          <p>
            Quân cờ <strong>{selectedPlayers.map((player) => player.name).join(', ')}</strong>
          </p>
        )}
      </div>
    </dialog>
  )
}
