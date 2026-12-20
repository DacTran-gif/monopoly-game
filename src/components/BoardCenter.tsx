import type { MoneyChange } from '../animation/useEffectPlayer'
import { MoneyLabels } from './MoneyLabels'
import { useLayoutEffect, useState } from 'react'
import { Activity, CircleParking, Layers2, Plane } from 'lucide-react'
import type { GameEffect, GameState } from '../engine/types'
import { DiceFace } from './DiceFace'
import { formatMoney } from '../shared/money'

interface BoardCenterProps {
  changes: readonly MoneyChange[]
  game: GameState
  pot: number
  currentEffect: GameEffect | null
  playing: boolean
}

export function BoardCenter({ changes, pot, game, currentEffect, playing }: BoardCenterProps) {
  const { lastDice, lastCard, events } = game
  const [settledDice, setSettledDice] = useState(lastDice)
  const rolling = currentEffect?.type === 'dice'

  useLayoutEffect(() => {
    // Giữ nhãn cũ cả khi hàng đợi vừa bắt đầu và chưa có bước đầu tiên.
    if (playing && (!currentEffect || rolling)) return
    const roll = game.effects.find(effect => effect.type === 'dice')
    setSettledDice(roll?.dice ?? lastDice)
  }, [currentEffect, playing, rolling, game.effects, lastDice])

  // lastCard đã có kết quả ngay khi tung, trước khi quân đi tới ô rút thẻ.
  const [revealed, setRevealed] = useState<GameEffect | null>(null)
  const drawing = currentEffect?.type === 'card' ? currentEffect : null
  useLayoutEffect(() => {
    if (drawing) setRevealed(drawing)
  }, [drawing])

  const previousDraw = revealed?.type === 'card' && game.effects.includes(revealed) ? revealed : null
  const waitingForDraw = playing && game.effects.some(effect => effect.type === 'card')
  const card = drawing ?? (waitingForDraw ? previousDraw : lastCard && {
    deck: lastCard.deck, text: lastCard.card.text,
  })
  const deckName = card?.deck === 'chance' ? 'Cơ Hội' : 'Khí Vận'

  const player = game.players[game.currentPlayer]
  const winner = game.players.find(candidate => candidate.id === game.winnerId)
  const choosingDestination = !playing && game.turnPhase === 'AWAITING_TILE_SELECTION'

  return (
    <div className="board-hub">
      <div className="hub-status">
        <span className="hub-context">{winner ? 'Kết thúc ván' : 'Đang tới lượt'}</span>
        <strong title={winner?.name ?? player.name}>{winner ? `${winner.name} thắng!` : player.name}</strong>
      </div>

      <div className="hub-turn-row">
        <div className="hub-dice" aria-label="Hai viên xúc xắc">
          <DiceFace rolling={rolling} value={settledDice?.[0]} />
          <DiceFace rolling={rolling} value={settledDice?.[1]} />
        </div>
        <div className="hub-parking">
          <MoneyLabels changes={changes} />
          <span><CircleParking size={15} aria-hidden="true" /> Quỹ Bãi Đỗ Xe</span>
          <strong title={formatMoney(pot)}>
            <span aria-hidden="true">{formatMoney(pot, true)}</span>
            <span className="sr-only">{formatMoney(pot)}</span>
          </strong>
        </div>
      </div>

      {(card || choosingDestination) && (
        <div className="hub-updates">
          {choosingDestination && (
            <p className="hub-selection" role="status">
              <Plane size={15} aria-hidden="true" />
              {player.kind === 'bot' ? 'Bot đang chọn ô đích.' : 'Chọn một ô trên bàn cờ để bay tới.'}
            </p>
          )}
          {card && (
            <div className="card-scene">
              <div className="card-turn" data-flipping={drawing ? true : undefined}
                key={drawing ? game.effects.indexOf(drawing) : 'settled'}>
                <div className="card-back" data-deck={card.deck} aria-hidden="true">
                  <Layers2 size={18} /> {deckName}
                </div>
                <article className="drawn-card" aria-label="Thẻ vừa rút">
                  <div className="drawn-card-title">
                    <Layers2 size={15} aria-hidden="true" />
                    <strong>{deckName}</strong>
                  </div>
                  <p>{card.text}</p>
                </article>
              </div>
            </div>
          )}
        </div>
      )}

      <section className="game-feed" aria-label="Diễn biến ván chơi">
        <h2><Activity size={15} aria-hidden="true" /> Diễn biến</h2>
        <div className="sr-only" role="status">{events.at(-1)}</div>
        <div className="game-feed-scroll" tabIndex={0}>
          {events.length === 0
            ? <p>Sẵn sàng tung xúc xắc.</p>
            : <ol>{[...events].reverse().map((event, index) => <li key={index}>{event}</li>)}</ol>}
        </div>
      </section>
    </div>
  )
}
