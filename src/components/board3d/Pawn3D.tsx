import { memo, useMemo } from 'react'
import { tilePosition } from '../BoardTileDialog'
import { Part3D } from './Part3D'
import { pawn } from './models'

export function pawnPoint(index: number, slot: number, count: number) {
  const spread = (slot - (count - 1) / 2) * 24
  if (index < 10) return [50 + spread, 82]
  if (index < 20) return [18, 50 + spread]
  if (index < 30) return [50 - spread, 18]
  return [82, 50 - spread]
}

type Props = {
  index: number
  slot: number
  count: number
  color: string
  name?: string
  /** Emoji linh vật hiện trên đầu quân. */
  emoji?: string
  unit: number
  motion?: 'hop' | 'leave' | 'arrive'
}

export const Pawn3D = memo(function Pawn3D({ index, slot, count, color, name, emoji, unit, motion }: Props) {
  const [x, y] = pawnPoint(index, slot, count)
  const [shadow, body] = useMemo(() => pawn(x, y, color, unit), [x, y, color, unit])
  const lift = unit * 0.64 + 2
  const badge = Math.max(18, Math.round(unit * 0.44))
  // translateZ đẩy nhãn về phía người xem để công trình phía sau ô (như cổng Xuất phát) không che mất.
  const above = (offset: number) => ({
    left: body.style.left,
    top: body.style.top,
    transform: body.style.transform + ' translateY(-' + offset + 'px) translateZ(' + Math.round(unit * 0.8) + 'px)',
  })
  return (
    <div className="b3-pawn" style={tilePosition(index)} data-motion={motion} aria-hidden="true">
      <Part3D part={shadow} />
      <div className="b3-figure" style={body.style}>
        <div className="b3-body">
          {body.faces.map((face, i) => (
            <span key={i} style={face.style} />
          ))}
        </div>
      </div>
      {emoji && (
        <span className="b3-badge" aria-hidden="true"
          style={{ ...above(lift), width: badge, height: badge, fontSize: badge * 0.62, borderColor: color }}>
          {emoji}
        </span>
      )}
      {name && <strong className="b3-name" style={above(emoji ? lift + badge + 3 : lift)}>{name}</strong>}
    </div>
  )
})
