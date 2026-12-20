import { memo, useMemo } from 'react'
import type { Color, Ownership } from '../../engine/types'
import { board } from '../../data/boardData'
import { formatMoney } from '../../shared/money'
import { spaceAmount, tilePosition } from '../BoardTileDialog'
import { Part3D } from './Part3D'
import { modelForTile, modelSize, tileRotation } from './models'

const TileModel = memo(
  function TileModel({
    index,
    u,
    ownership,
    color,
  }: {
    index: number
    u: number
    ownership?: Ownership
    color?: string
  }) {
    const space = board[index]
    const c = u * 1.6,
      f = u * 0.7
    const rotation = tileRotation(index)
    const size = modelSize(space, ownership?.buildings ?? 0, f, u, c)
    const corner = index % 10 === 0
    const shift = 0.09 * c
    const offset = c / 2 - 0.05 * u - size / 2
    const dx = corner
      ? index === 0 || index === 30
        ? -shift
        : shift
      : rotation === 90
        ? offset
        : rotation === -90
          ? -offset
          : 0
    const dy = corner
      ? index < 20
        ? -shift
        : shift
      : rotation === 0
        ? -offset
        : rotation === 180
          ? offset
          : 0
    const parts = useMemo(
      () => modelForTile(space, ownership, color, f, u, c),
      [space, ownership, color, f, u, c],
    )
    return (
      <div
        className="b3-model"
        aria-hidden="true"
        style={{
          width: size,
          height: size,
          transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) rotateZ(${rotation}deg)`,
        }}
      >
        {parts.map((part, i) => (
          <Part3D key={i} part={part} />
        ))}
      </div>
    )
  },
  (a, b) =>
    a.index === b.index &&
    a.u === b.u &&
    a.color === b.color &&
    a.ownership?.buildings === b.ownership?.buildings,
)

const colors: Record<Color, string> = {
  brown: '#8a5a3c',
  light_blue: '#5fa8c4',
  pink: '#c8668f',
  orange: '#d9822b',
  red: '#c0392b',
  yellow: '#e0b23a',
  green: '#4f8a4b',
  dark_blue: '#2f4f8f',
}

type TileProps = {
  index: number
  size: number
  ownerId?: number
  buildings: number
  mortgaged: boolean
  ink?: string
  label: string
  active: boolean
  choosing: boolean
  disabled: boolean
}

export const Tile3D = memo(function Tile3D({
  index: i,
  size,
  ownerId,
  buildings,
  mortgaged,
  ink,
  label,
  active,
  choosing,
  disabled,
}: TileProps) {
  const space = board[i]
  const rot = tileRotation(i)
  const corner = i % 10 === 0
  const amount = spaceAmount(space)
  const hotel = buildings === 5
  const owner = useMemo(
    () => (ownerId === undefined ? undefined : { ownerId, buildings, mortgaged }),
    [ownerId, buildings, mortgaged],
  )
  return (
    <button
      type="button"
      className="b3-tile"
      data-index={i}
      data-kind={space.type}
      data-corner={corner || undefined}
      aria-label={label}
      aria-current={active ? 'location' : undefined}
      aria-haspopup={choosing ? undefined : 'dialog'}
      disabled={disabled}
      style={tilePosition(i)}
    >
      <span
        aria-hidden="true"
        className="b3-print"
        style={{
          transform: `translate(-50%,-50%) rotate(${rot}deg)`,
          width: Math.abs(rot) === 90 ? '62.5%' : '100%',
          height: Math.abs(rot) === 90 ? '160%' : '100%',
        }}
      >
        {space.type === 'property' && <i className="b3-band" style={{ background: colors[space.color] }} />}
        <strong>{space.name}</strong>
        {amount !== undefined && (
          <small>
            {space.type === 'go' ? '+' : ''}
            {formatMoney(amount, true)}
          </small>
        )}
        {ink && <i className="b3-owner" style={{ background: ink }} />}
        {!!buildings && <b>{hotel ? 'KS' : buildings}</b>}
      </span>
      {size > 12 && <TileModel index={i} u={(size - 12) / 12.2} ownership={owner} color={ink} />}
    </button>
  )
})
