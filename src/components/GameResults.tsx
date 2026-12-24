import { useEffect, useRef, type CSSProperties } from 'react'
import { ChartLine, House, RotateCcw, Trophy, X } from 'lucide-react'
import type { GameState } from '../engine/types'
import { formatDuration, leadSummary, standings, winHeadline, winSummary } from '../results'
import { formatBillions } from '../shared/money'
import { characterOf } from '../shared/characters'
import { MascotIcon } from './MascotIcon'
import { WorthChart } from './WorthChart'
import './game-results.css'

interface Props {
  game: GameState
  tokenColors: readonly string[]
  /** Thời gian đã chơi; bỏ trống khi không theo dõi (ván online). */
  elapsedMs?: number
  onClose: () => void
  onHome?: () => void
  onNewGame?: () => void
}

export function GameResults({ game, tokenColors, elapsedMs, onClose, onHome, onNewGame }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    if (element && !element.open) element.showModal()
  }, [])

  const rows = standings(game)
  const [winner] = rows
  const story = leadSummary(game)

  return (
    <dialog ref={dialog} className="results-dialog" aria-labelledby="results-title" onClose={onClose}>
      <div className="results-layout">
        <section className="results-summary">
          <button type="button" className="results-close" aria-label="Đóng và xem bàn cờ" onClick={() => dialog.current?.close()}>
            <X size={18} aria-hidden="true" />
          </button>
          <div className="results-heading">
            <span className="results-trophy"><Trophy size={26} aria-hidden="true" /></span>
            <div>
              <p className="results-eyebrow">{winHeadline(game)}</p>
              <h2 id="results-title">{winner.player.name} thắng!</h2>
            </div>
          </div>
          <p className="results-lede">{winSummary(winner)}</p>

          <ol className="results-ranking" aria-label="Xếp hạng">
            {rows.map(row => (
              <li key={row.player.id} className={row.rank === 1 ? 'is-winner' : undefined}>
                <span className="results-rank">{row.rank}</span>
                <span className={`results-token${characterOf(tokenColors[row.player.id]) ? ' has-art' : ''}`}
                  style={{ '--token': tokenColors[row.player.id] } as CSSProperties} aria-hidden="true">
                  <MascotIcon color={tokenColors[row.player.id]} fallback={row.player.id + 1} />
                </span>
                <span className="results-name">{row.player.name}</span>
                <span className="results-meta">{row.player.bankrupt ? 'Phá sản' : `${row.properties} ô`}</span>
                <strong className="results-worth">{formatBillions(row.netWorth, 2)}</strong>
              </li>
            ))}
          </ol>

          <dl className="results-stats">
            <div><dt>Số vòng</dt><dd>{game.round}</dd></div>
            {elapsedMs !== undefined && <div><dt>Thời gian</dt><dd>{formatDuration(elapsedMs)}</dd></div>}
            <div><dt>Khách sạn</dt><dd>{winner.hotels}</dd></div>
          </dl>

          {(onHome || onNewGame) && (
            <div className="results-actions">
              {onHome && (
                <button type="button" className="button-secondary" onClick={onHome}>
                  <House size={17} aria-hidden="true" /> Màn hình chính
                </button>
              )}
              {onNewGame && (
                <button type="button" className="button-primary" onClick={onNewGame}>
                  <RotateCcw size={17} aria-hidden="true" /> Chơi ván mới
                </button>
              )}
            </div>
          )}
        </section>

        <section className="results-chart" aria-labelledby="results-chart-title">
          <h3 id="results-chart-title"><ChartLine size={18} aria-hidden="true" /> Tổng tài sản qua từng vòng</h3>
          <WorthChart game={game} tokenColors={tokenColors} />
          {story && <p className="results-story">{story}</p>}
        </section>
      </div>
    </dialog>
  )
}
