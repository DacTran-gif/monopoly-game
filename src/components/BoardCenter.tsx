import { Activity, CircleParking, Layers2, Plane } from 'lucide-react'
import type { GameState } from '../engine/types'
import { DiceFace } from './DiceFace'
import { formatMoney } from './money'

export function BoardCenter({ game }: { game: GameState }) {
  const { lastDice, lastCard, events } = game
  const player = game.players[game.currentPlayer]
  const winner = game.players.find(candidate => candidate.id === game.winnerId)
  const choosingDestination = game.turnPhase === 'AWAITING_TILE_SELECTION'

  return (
    <div className="board-hub">
      <div className="hub-status">
        <span className="hub-context">{winner ? 'Kết thúc ván' : 'Đang tới lượt'}</span>
        <strong title={winner?.name ?? player.name}>{winner ? `${winner.name} thắng!` : player.name}</strong>
      </div>

      <div className="hub-turn-row">
        <div className="hub-dice" aria-label="Hai viên xúc xắc">
          <DiceFace value={lastDice?.[0]} />
          <DiceFace value={lastDice?.[1]} />
        </div>
        <div className="hub-parking">
          <span><CircleParking size={15} aria-hidden="true" /> Quỹ Bãi Đỗ Xe</span>
          <strong title={formatMoney(game.freeParkingPot)}>
            <span aria-hidden="true">{formatMoney(game.freeParkingPot, true)}</span>
            <span className="sr-only">{formatMoney(game.freeParkingPot)}</span>
          </strong>
        </div>
      </div>

      {(lastCard || choosingDestination) && (
        <div className="hub-updates">
          {choosingDestination && (
            <p className="hub-selection" role="status">
              <Plane size={15} aria-hidden="true" />
              {player.kind === 'bot' ? 'Bot đang chọn ô đích.' : 'Chọn một ô trên bàn cờ để bay tới.'}
            </p>
          )}
          {lastCard && (
            <article className="drawn-card" aria-label="Thẻ vừa rút">
              <div className="drawn-card-title">
                <Layers2 size={15} aria-hidden="true" />
                <strong>{lastCard.deck === 'chance' ? 'Cơ Hội' : 'Khí Vận'}</strong>
              </div>
              <p>{lastCard.card.text}</p>
            </article>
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
