import type { ReactNode } from 'react'
import { characterOf } from '../shared/characters'

/** Hình linh vật theo màu quân. Màu không có linh vật thì hiện `fallback` (thường là số ghế). */
export function MascotIcon({ color, fallback = null }: { color: string; fallback?: ReactNode }) {
  const art = characterOf(color)?.art
  return art ? <img className="mascot-icon" src={art} alt="" draggable={false} /> : <>{fallback}</>
}
