import { useEffect, useRef, useState } from 'react'
import type { GameEffect, GameState } from '../../engine/types'

type Card = Extract<GameEffect, { type: 'card' }>

export function CardOverlay({ game, effect }: { game: GameState; effect?: GameEffect | null }) {
  const previous = useRef(game.actionId)
  const [shown, setShown] = useState<{ card: Card; id: number } | null>(null)
  useEffect(() => {
    const last = previous.current
    previous.current = game.actionId
    if (game.actionId < last) setShown(null)
    // Khi giảm chuyển động, hook hoàn tất ngay nên không có khung card trung gian.
    const card =
      effect?.type === 'card'
        ? effect
        : game.actionId === last + 1 && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
          ? game.effects.find((e) => e.type === 'card')
          : undefined
    if (card) setShown((old) => ({ card, id: (old?.id ?? 0) + 1 }))
  }, [game, effect])
  useEffect(() => {
    if (!shown) return
    const timer = window.setTimeout(() => setShown(null), 2950)
    return () => window.clearTimeout(timer)
  }, [shown])
  if (!shown) return null
  const { deck, text } = shown.card
  const label = deck === 'chance' ? 'Cơ Hội' : 'Khí Vận'
  return (
    <div key={shown.id} className="b3-overlay card-scene" role="status">
      <div className="card-turn" data-flipping>
        <div className="card-back" data-deck={deck} aria-hidden="true">
          {label}
        </div>
        <div className="drawn-card">
          <strong>{label}</strong>
          <p>{text}</p>
        </div>
      </div>
    </div>
  )
}
