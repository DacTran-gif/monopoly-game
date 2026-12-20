import { useEffect, useLayoutEffect, useState } from 'react'
import type { GameEffect, GameState } from '../engine/types'
import { buildTimeline } from './timeline'

export interface MoneyChange {
  id: string
  effect: Extract<GameEffect, { type: 'cash' | 'pot' }>
  duration: number
  expires: number
}

function snapshot(game: GameState | null) {
  return {
    pot: game?.freeParkingPot ?? 0,
    positions: game?.players.map(player => player.position) ?? [],
    cash: game?.players.map(player => player.cash) ?? [],
    currentEffect: null as GameEffect | null,
  }
}

export function useEffectPlayer(game: GameState | null, onEffect?: (effect: GameEffect) => void, scale = 1, teleportMs = 0) {
  const [changes, setChanges] = useState<MoneyChange[]>([])
  const first = changes[0]
  useEffect(() => {
    if (!first) return
    const timer = window.setTimeout(() => {
      setChanges(list => list.filter(change => change !== first))
    }, Math.max(0, first.expires - performance.now()))
    return () => window.clearTimeout(timer)
  }, [first])

  const [completed, setCompleted] = useState(game)
  const [frame, setFrame] = useState(() => snapshot(game))
  // Khi đồng bộ bỏ qua nhiều thao tác, effects chỉ mô tả thao tác cuối.
  const playing = !!game && !!completed && game.actionId === completed.actionId + 1

  useLayoutEffect(() => {
    if (game === completed) return
    if (!playing) setChanges([])
    function finish() {
      setFrame(snapshot(game))
      setCompleted(game)
    }
    if (!playing || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      // Giảm chuyển động vẫn giữ âm thanh, mỗi lần di chuyển chỉ phát một tiếng.
      if (playing) game.effects.forEach(effect => onEffect?.(effect))
      finish()
      return
    }

    const timeline = buildTimeline(game.effects, { teleport: teleportMs })
    const { positions, cash } = snapshot(completed)
    let pot = completed.freeParkingPot
    const actionId = game.actionId
    let index = 0
    let timer: number | undefined
    let paint: number | undefined

    function advance() {
      // Gộp các bước tức thời vào cùng lần cập nhật giao diện.
      while (index < timeline.length) {
        const { effect, duration } = timeline[index++]
        // Báo cả các bước tức thời như teleport trước khi gộp khung hình.
        onEffect?.(effect)
        if (effect.type === 'move' || effect.type === 'teleport') positions[effect.playerId] = effect.to
        if (effect.type === 'cash') cash[effect.playerId] += effect.amount
        if (effect.type === 'pot') pot += effect.amount
        // Nhãn tồn tại độc lập với bước cash (500 ms) và pot (0 ms).
        if (effect.type === 'cash' || effect.type === 'pot') {
          const labelDuration = 900 * scale
          const change = { id: `${actionId}-${index}`, effect, duration: labelDuration, expires: performance.now() + labelDuration }
          setChanges(list => [...list, change])
        }
        if (duration > 0) {
          setFrame({ pot, positions: [...positions], cash: [...cash], currentEffect: effect })
          // Với bàn 3D, đợi trình duyệt vẽ bước đi trước khi tính thời gian
          // để máy chậm không bỏ qua quân đang nhảy hoặc chuyển vào tù.
          const schedule = () => { timer = window.setTimeout(advance, duration * scale) }
          if (teleportMs && (effect.type === 'move' || effect.type === 'teleport')) {
            paint = requestAnimationFrame(() => {
              paint = requestAnimationFrame(schedule)
            })
          } else schedule()
          return
        }
      }
      finish()
    }

    advance()
    return () => {
      window.clearTimeout(timer)
      if (paint !== undefined) cancelAnimationFrame(paint)
    }
  }, [game, completed, playing, onEffect, scale, teleportMs])

  return { playing, changes, ...(playing ? frame : snapshot(game)) }
}
