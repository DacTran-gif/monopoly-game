import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { winNetWorth } from '../data/boardData'
import type { GameState } from '../engine/types'
import { historyRounds } from '../results'
import { formatBillions, formatMoney } from '../shared/money'

const height = 250
const margin = { top: 16, right: 30, bottom: 30, left: 40 }
const plotHeight = height - margin.top - margin.bottom
const billion = 1_000_000_000

function niceStep(max: number) {
  return [0.25, 0.5, 1, 2, 5].map(step => step * billion).find(step => max / step <= 5) ?? 10 * billion
}

function roundLabel(round: number) {
  return round === 0 ? 'Bắt đầu' : `Vòng ${round}`
}

interface Props {
  game: GameState
  tokenColors: readonly string[]
}

export function WorthChart({ game, tokenColors }: Props) {
  const history = game.worthHistory
  const rounds = historyRounds(game)
  const [active, setActive] = useState<number | null>(null)
  // Vẽ theo bề rộng thật của khung để chữ trên trục giữ cỡ 11px cả trên điện thoại.
  const plot = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(520)
  useLayoutEffect(() => {
    const element = plot.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(260, Math.round(entry.contentRect.width))))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const plotWidth = width - margin.left - margin.right

  if (history.length < 2) {
    return <p className="worth-chart-empty">Ván này chưa đủ số vòng để vẽ biểu đồ.</p>
  }

  const target = winNetWorth(game.players.length)
  const step = niceStep(Math.max(target, ...history.flat()))
  const top = Math.ceil(Math.max(target, ...history.flat()) / step) * step
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step)
  const x = (index: number) => margin.left + (index / (history.length - 1)) * plotWidth
  const y = (amount: number) => margin.top + plotHeight - (amount / top) * plotHeight
  const labelEvery = Math.ceil(history.length / Math.max(3, Math.floor(plotWidth / 48)))
  const lastIndex = history.length - 1

  function pick(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const position = ((event.clientX - box.left) / box.width) * width
    const index = Math.round(((position - margin.left) / plotWidth) * lastIndex)
    setActive(Math.min(lastIndex, Math.max(0, index)))
  }

  function move(event: KeyboardEvent<SVGSVGElement>) {
    const delta = { ArrowRight: 1, ArrowLeft: -1, Home: -Infinity, End: Infinity }[event.key]
    if (delta === undefined) return
    event.preventDefault()
    setActive(index => Math.min(lastIndex, Math.max(0, (index ?? lastIndex) + delta)))
  }

  const readout = active === null ? null : game.players
    .map(player => ({ player, amount: history[active][player.id] }))
    .sort((a, b) => b.amount - a.amount)

  return (
    <div className="worth-chart">
      <ul className="worth-legend" aria-label="Chú giải">
        {game.players.map(player => (
          <li key={player.id}>
            <span className="worth-key" style={{ background: tokenColors[player.id] }} aria-hidden="true" />
            <span className="worth-seat" aria-hidden="true">{player.id + 1}</span>
            {player.name}
          </li>
        ))}
      </ul>
      <div className="worth-plot" ref={plot}>
        <svg viewBox={`0 0 ${width} ${height}`} role="img" tabIndex={0}
          aria-label="Biểu đồ tổng tài sản qua từng vòng. Dùng phím mũi tên để xem số liệu từng vòng."
          onPointerMove={pick} onPointerLeave={() => setActive(null)} onKeyDown={move}
          onFocus={() => setActive(lastIndex)} onBlur={() => setActive(null)}>
          {ticks.map(tick => (
            <g key={tick}>
              <line className="worth-grid" x1={margin.left} x2={width - margin.right} y1={y(tick)} y2={y(tick)} />
              <text className="worth-axis" x={margin.left - 6} y={y(tick)} textAnchor="end" dominantBaseline="middle">
                {tick === 0 ? '0' : formatBillions(tick, 2).replace(' tỷ', '')}
              </text>
            </g>
          ))}
          <text className="worth-axis" x={margin.left - 6} y={6} textAnchor="end">tỷ</text>
          {rounds.map((round, index) => ((index % labelEvery === 0 && lastIndex - index >= labelEvery / 2) || index === lastIndex) && (
            <text key={index} className="worth-axis" x={x(index)} y={height - 8} textAnchor="middle">
              {round === 0 ? 'Đầu' : round}
            </text>
          ))}
          <line className="worth-target" x1={margin.left} x2={width - margin.right} y1={y(target)} y2={y(target)} />
          <text className="worth-target-label" x={margin.left + 4} y={y(target) - 5}>
            Mốc thắng {formatBillions(target)}
          </text>
          {game.players.map(player => (
            <polyline key={player.id} className="worth-line" stroke={tokenColors[player.id]}
              points={history.map((worth, index) => `${x(index)},${y(worth[player.id])}`).join(' ')} />
          ))}
          {active !== null && (
            <g>
              <line className="worth-crosshair" x1={x(active)} x2={x(active)} y1={margin.top} y2={margin.top + plotHeight} />
              {game.players.map(player => (
                <circle key={player.id} className="worth-dot" cx={x(active)} cy={y(history[active][player.id])} r={4}
                  fill={tokenColors[player.id]} />
              ))}
            </g>
          )}
          {game.players.map(player => (
            <g key={player.id} aria-hidden="true">
              <circle className="worth-end" cx={x(lastIndex)} cy={y(history[lastIndex][player.id])} r={9}
                fill={tokenColors[player.id]} />
              <text className="worth-end-label" x={x(lastIndex)} y={y(history[lastIndex][player.id])}
                textAnchor="middle" dominantBaseline="central">{player.id + 1}</text>
            </g>
          ))}
        </svg>
        {readout && active !== null && (
          <div className="worth-tooltip" role="status"
            style={{ left: `${(x(active) / width) * 100}%`, transform: `translateX(${active > lastIndex / 2 ? '-105%' : '5%'})` }}>
            <strong>{roundLabel(rounds[active])}</strong>
            {readout.map(({ player, amount }) => (
              <span key={player.id}>
                <i style={{ background: tokenColors[player.id] }} aria-hidden="true" />
                <b>{formatBillions(amount, 2)}</b> {player.name}
              </span>
            ))}
          </div>
        )}
      </div>
      <details className="worth-table">
        <summary>Xem bảng số liệu</summary>
        <div className="worth-table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Mốc</th>
                {game.players.map(player => <th key={player.id} scope="col">{player.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {history.map((worth, index) => (
                <tr key={index}>
                  <th scope="row">{roundLabel(rounds[index])}</th>
                  {worth.map((amount, id) => <td key={id}>{formatMoney(amount)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
