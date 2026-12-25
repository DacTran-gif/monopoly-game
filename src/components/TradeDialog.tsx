import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeftRight } from 'lucide-react'
import { board } from '../data/boardData'
import { tradeBlockReason } from '../engine/gameEngine'
import type { GameAction, GameState, Player, TradeSide } from '../engine/types'
import { formatMoney } from '../shared/money'
import { maxMillions, parseMillions, tradeFormError } from './tradeForm'

interface Props {
  online?: boolean
  game: GameState
  onAction: (action: GameAction) => void
}

function propertyName(game: GameState, index: number) {
  return board[index].name + (game.properties[index]?.mortgaged ? ' (đang thế chấp)' : '')
}

function SideFields({ game, owner, side }: { game: GameState; owner: Player; side: 'give' | 'take' }) {
  const assets = board.filter(space => game.properties[space.index]?.ownerId === owner.id)
  return (
    <fieldset className="trade-side">
      <legend>{owner.name} đưa</legend>
      {assets.map(({ index }) => {
        const reason = tradeBlockReason(game, owner.id, index)
        return (
          <label key={index} className="trade-asset">
            <input type="checkbox" name={side} value={index} disabled={!!reason} />
            <span>{propertyName(game, index)}{reason && <small>{reason}</small>}</span>
          </label>
        )
      })}
      <label>Tiền (triệu đồng) · tối đa {maxMillions(owner.cash).toLocaleString('vi-VN')} triệu
        <input type="number" name={side + 'Cash'} min={0} max={maxMillions(owner.cash)} step={1} inputMode="numeric" placeholder="0" />
      </label>
      <label>Thẻ ra tù · tối đa {owner.jailCards}
        <input type="number" name={side + 'Cards'} min={0} max={owner.jailCards} step={1} defaultValue={0} />
      </label>
    </fieldset>
  )
}

function readSide(data: FormData, side: string): TradeSide {
  return {
    properties: data.getAll(side).map(Number),
    cash: parseMillions(String(data.get(side + 'Cash') ?? '')),
    jailCards: Number(data.get(side + 'Cards')),
  }
}

function Summary({ game, side, title }: { game: GameState; side: TradeSide; title: string }) {
  return (
    <section className="trade-side">
      <h3>{title}</h3>
      {side.properties.map(index => <p key={index}>{propertyName(game, index)}</p>)}
      {side.cash > 0 && <p>{formatMoney(side.cash)}</p>}
      {side.jailCards > 0 && <p>{side.jailCards} thẻ ra tù</p>}
    </section>
  )
}

function TradeDialog({ online, game, onAction, close }: Props & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const recipients = game.players.filter(player => !player.bankrupt && player.id !== game.currentPlayer)
  const [toId, setToId] = useState(recipients[0].id)
  const [error, setError] = useState<string | null>(null)
  const { trade } = game
  useLayoutEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])

  return (
    <dialog ref={dialog} className="trade-dialog" aria-labelledby="trade-title"
      onCancel={event => trade ? event.preventDefault() : close()}>
      {trade ? (
        <>
          <h2 id="trade-title">{online ? 'Đề nghị giao dịch' : `Đưa máy cho ${game.players[trade.toId].name}`}</h2>
          <p>{game.players[trade.fromId].name} đề nghị giao dịch với bạn.</p>
          <Summary game={game} side={trade.give} title="Bạn nhận" />
          <Summary game={game} side={trade.take} title="Bạn đưa" />
          <div className="trade-actions">
            <button className="button-secondary" onClick={() => onAction({ kind: 'rejectTrade' })}>Từ chối</button>
            <button className="button-primary" onClick={() => onAction({ kind: 'acceptTrade' })}>Đồng ý</button>
          </div>
        </>
      ) : (
        <form noValidate onChange={() => setError(null)} onSubmit={event => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          const offer = { fromId: game.currentPlayer, toId, give: readSide(data, 'give'), take: readSide(data, 'take') }
          const problem = tradeFormError(game, offer)
          if (problem) return setError(problem)
          close()
          onAction({ kind: 'proposeTrade', offer })
        }}>
          <h2 id="trade-title">Giao dịch</h2>
          <label>Người nhận
            <select value={toId} onChange={event => setToId(Number(event.target.value))}>
              {recipients.map(player => <option key={player.id} value={player.id}>{player.name}</option>)}
            </select>
          </label>
          <SideFields game={game} owner={game.players[game.currentPlayer]} side="give" />
          <SideFields key={toId} game={game} owner={game.players[toId]} side="take" />
          {error && <p role="alert">{error}</p>}
          <div className="trade-actions">
            <button type="button" className="button-secondary" onClick={close}>Hủy</button>
            <button className="button-primary" type="submit">Gửi đề nghị</button>
          </div>
        </form>
      )}
    </dialog>
  )
}

export function TradeControls({ online, game, onAction, playing }: Props & { playing: boolean }) {
  const [open, setOpen] = useState(false)
  const player = game.players[game.currentPlayer]
  if (game.trade) {
    const recipient = game.players[game.trade.toId]
    if (recipient.kind === 'bot') return <p className="p-3" role="status">{recipient.name} đang xem đề nghị…</p>
    return <TradeDialog key="review" online={online} game={game} onAction={onAction} close={() => {}} />
  }
  if (player.kind === 'bot' || player.bankrupt || !['ROLL', 'END'].includes(game.turnPhase)
    || !game.players.some(other => other.id !== player.id && !other.bankrupt)) return null
  return (
    <>
      <button type="button" className="button-secondary mx-4 mb-3" disabled={playing}
        aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <ArrowLeftRight size={16} aria-hidden="true" /> Giao dịch
      </button>
      {open && <TradeDialog game={game} onAction={onAction} close={() => setOpen(false)} />}
    </>
  )
}
