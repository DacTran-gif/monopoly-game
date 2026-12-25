import { TradeControls } from './TradeDialog'
import type { MoneyChange } from '../animation/useEffectPlayer'
import { MoneyLabels } from './MoneyLabels'
import { Activity, Banknote, Bot, ChartLine, ChevronDown, Dices, House, Hotel, KeyRound, Landmark, MapPin, SkipForward, Timer, Trophy, Undo2 } from 'lucide-react'
import { board, JAIL_FINE, winNetWorth } from '../data/boardData'
import { BID_INCREMENT, actingPlayerId, applyAction, calculateNetWorth } from '../engine/gameEngine'
import type { GameAction, GameState, Ownership, Player, Property } from '../engine/types'
import { formatBillions, formatClock, formatMoney } from '../shared/money'
import { characterOf } from '../shared/characters'
import { MascotIcon } from './MascotIcon'
import './player-panel.css'

interface PlayerPanelProps {
  /** Thời gian còn lại của ván có giới hạn; bỏ trống nếu không giới hạn. */
  remainingMs?: number
  /** Mở lại hộp thoại kết quả sau khi ván kết thúc. */
  onShowResults?: () => void
  onlineClientCanAct?: boolean
  hasHistory: boolean
  onUndo?: () => void
  changes: readonly MoneyChange[]
  cash: readonly number[]
  playing: boolean
  /** Hoạt ảnh đang chạy; mặc định bằng playing. Ván online dùng playing để khóa điều khiển. */
  animating?: boolean
  game: GameState
  tokenColors: readonly string[]
  onAction: (action: GameAction) => void
}

function ownedProperties(game: GameState, playerId: number) {
  return board.flatMap(space => {
    if (!('price' in space)) return []
    const ownership = game.properties[space.index]
    return ownership?.ownerId === playerId ? [{ space, ownership }] : []
  })
}

function buildingStatus(buildings: number) {
  if (buildings === 5) return '1 khách sạn'
  return `${buildings} nhà`
}

function PropertyActions({
  space, ownership, game, onAction,
}: { space: Property; ownership: Ownership; game: GameState; onAction: PlayerPanelProps['onAction'] }) {
  const { index } = space
  const build: GameAction = { kind: 'build', index }
  const sell: GameAction = { kind: 'sell', index }
  const finance: GameAction = { kind: ownership.mortgaged ? 'unmortgage' : 'mortgage', index }
  const buildAvailable = space.type === 'property' && applyAction(game, build) !== game
  const sellAvailable = ownership.buildings > 0 && applyAction(game, sell) !== game
  const financeAvailable = applyAction(game, finance) !== game
  const financeAmount = ownership.mortgaged ? space.mortgageValue * 110 / 100 : space.mortgageValue
  let buildHint: string | undefined
  if (space.type === 'property' && !buildAvailable && ownership.buildings < 5) {
    const pledgedPeer = board.some(tile => {
      if (tile.type !== 'property' || tile.color !== space.color) return false
      const asset = game.properties[tile.index]
      return asset?.mortgaged && asset.ownerId === ownership.ownerId
    })
    if (ownership.mortgaged) buildHint = 'Hãy chuộc ô đất này trước khi xây.'
    else if (game.players[game.currentPlayer].cash < space.houseCost) buildHint = 'Tiền mặt chưa đủ để xây.'
    else if (pledgedPeer) buildHint = 'Hãy chuộc các ô cùng màu của bạn trước khi xây.'
    else buildHint = 'Hãy xây đồng đều trên các ô cùng màu bạn đang sở hữu.'
  }

  return (
    <div className="property-actions">
      <div className="property-actions-grid">
        {space.type === 'property' && (
          <>
            <button type="button" className="button-secondary" disabled={!buildAvailable} onClick={() => onAction(build)}>
              <span>{ownership.buildings >= 4 ? 'Xây khách sạn' : 'Xây nhà'}</span>
              <small>−{formatMoney(space.houseCost)}</small>
            </button>
            <button type="button" className="button-secondary" disabled={!sellAvailable} onClick={() => onAction(sell)}>
              <span>{ownership.buildings === 5 ? 'Bán khách sạn' : 'Bán nhà'}</span>
              <small>+{formatMoney(space.houseCost / 2)}</small>
            </button>
          </>
        )}
        <button type="button" className="button-secondary" disabled={!financeAvailable} onClick={() => onAction(finance)}>
          <span>{ownership.mortgaged ? 'Chuộc tài sản' : 'Thế chấp'}</span>
          <small>{ownership.mortgaged ? '−' : '+'}{formatMoney(financeAmount)}</small>
        </button>
      </div>
      {buildHint && <p className="player-action-hint">{buildHint}</p>}
      {ownership.buildings > 0 && !sellAvailable && (
        <p className="player-action-hint">Hãy bán ở ô có nhiều công trình nhất trong bộ màu trước.</p>
      )}
      {!financeAvailable && (
        <p className="player-action-hint">
          {ownership.mortgaged ? 'Tiền mặt chưa đủ để chuộc tài sản.' : 'Hãy bán hết công trình trong bộ màu trước khi thế chấp.'}
        </p>
      )}
    </div>
  )
}

function PropertyList({ game, playerId, manageable, onAction }: {
  game: GameState
  playerId: number
  manageable: boolean
  onAction: PlayerPanelProps['onAction']
}) {
  const assets = ownedProperties(game, playerId)
  if (!assets.length) return <p className="player-empty">Chưa sở hữu tài sản.</p>

  return (
    <ul className="player-properties">
      {assets.map(({ space, ownership }) => {
        const Icon = ownership.buildings === 5 ? Hotel : space.type === 'property' ? House : Landmark
        const summary = (
          <>
            <Icon size={15} aria-hidden="true" className="asset-icon" />
            <span className="asset-copy">
              <strong>{space.name}</strong>
              <small>{formatMoney(space.price)}</small>
            </span>
            {ownership.mortgaged ? <span className="asset-status">Đã thế chấp</span>
              : space.type === 'property' && ownership.buildings > 0 && (
                <span className="asset-status">{buildingStatus(ownership.buildings)}</span>
              )}
          </>
        )

        return (
          <li className="player-property" key={space.index}>
            {manageable ? (
              <details>
                <summary className="asset-summary">
                  {summary}
                  <ChevronDown size={14} className="asset-chevron" aria-hidden="true" />
                </summary>
                <PropertyActions space={space} ownership={ownership} game={game} onAction={onAction} />
              </details>
            ) : <div className="asset-summary">{summary}</div>}
          </li>
        )
      })}
    </ul>
  )
}

function PlayerOverview({ changes, game, player, color, cash }: { changes: readonly MoneyChange[]; cash: number; game: GameState; player: Player; color: string }) {
  const netWorth = calculateNetWorth(game, player.id)
  const target = winNetWorth(game.players.length)
  const hasArt = Boolean(characterOf(color))
  return (
    <div className="player-overview">
      <div className="player-identity">
        <span className={`panel-token${hasArt ? ' has-art' : ''}`} style={hasArt ? { borderColor: color } : { backgroundColor: color }} aria-hidden="true">
          <MascotIcon color={color} fallback={player.id + 1} />
        </span>
        <div className="player-name">
          <div className="player-name-line">
            <strong>{player.name}</strong>
            {player.kind === 'bot' && <span className="player-kind"><Bot size={12} aria-hidden="true" /> Bot</span>}
          </div>
          <span>
            {player.bankrupt ? 'Phá sản' : player.inJail ? 'Đang ở tù' : board[player.position].name}
          </span>
        </div>
        <div className="player-balance">
          <MoneyLabels changes={changes} playerId={player.id} />
          <span>Tiền mặt</span>
          <strong>{formatMoney(cash)}</strong>
        </div>
      </div>
      <div className="player-wealth">
        <div>
          <span>Tổng tài sản</span>
          <strong>{formatMoney(netWorth)}</strong>
        </div>
        <div className="player-wealth-progress">
          <progress value={Math.min(netWorth, target)} max={target}
            aria-label={`Tiến độ của ${player.name} tới mốc thắng ${formatBillions(target)} đồng`}
            aria-valuetext={`${formatMoney(netWorth)} trên ${formatMoney(target)}`} />
          <span aria-hidden="true">Mục tiêu {formatBillions(target)}</span>
        </div>
      </div>
    </div>
  )
}

export function PlayerPanel({ remainingMs, onShowResults, onlineClientCanAct, hasHistory, onUndo, changes, game, cash, playing, animating = playing, tokenColors, onAction }: PlayerPanelProps) {
  const winner = game.players.find(player => player.id === game.winnerId)
  const current = winner ?? game.players[game.currentPlayer]
  const { auction } = game
  const actor = game.players[actingPlayerId(game)]
  const botTurn = !winner && actor.kind === 'bot'
  const selectingTile = game.turnPhase === 'AWAITING_TILE_SELECTION'
  const space = board[current.position]
  const canRoll = game.turnPhase === 'ROLL'
  const canEnd = game.turnPhase === 'BUY' || game.turnPhase === 'END'
  const askingToBuy = game.turnPhase === 'BUY' && 'price' in space
  const forSale = askingToBuy && !game.properties[space.index]
  const canBuy = forSale && current.cash >= space.price
  const canLeaveJail = current.inJail && canRoll
  const assetCount = ownedProperties(game, current.id).length

  return (
    <aside className="player-panel" aria-label="Điều khiển người chơi">
      <section className="turn-panel" aria-labelledby="turn-panel-heading">
        <h2 id="turn-panel-heading" className="panel-heading">
          {winner ? <Trophy size={18} aria-hidden="true" /> : <MapPin size={18} aria-hidden="true" />}
          {winner ? 'Người chiến thắng' : 'Lượt hiện tại'}
          <span className="turn-status">
            <span>Vòng {game.round}</span>
            {remainingMs !== undefined && !winner && (
              <span role="timer" aria-label="Thời gian còn lại" className={remainingMs < 60_000 ? 'turn-clock is-low' : 'turn-clock'}>
                <Timer size={14} aria-hidden="true" /> {formatClock(remainingMs)}
              </span>
            )}
          </span>
        </h2>
        <PlayerOverview changes={changes} game={game} player={current} cash={cash[current.id]} color={tokenColors[current.id]} />

        <p className="mobile-latest" role="status">{game.events.at(-1) ?? 'Sẵn sàng tung xúc xắc.'}</p>
        {game.lastCard && !animating && (
          <div className="last-card" data-deck={game.lastCard.deck}>
            <strong>Thẻ {game.lastCard.deck === 'chance' ? 'Cơ Hội' : 'Khí Vận'} vừa rút</strong>
            <p>{game.lastCard.card.text}</p>
          </div>
        )}
        {winner && onShowResults && (
          <button type="button" className="button-primary mx-4 mb-3" onClick={onShowResults}>
            <ChartLine size={16} aria-hidden="true" /> Xem kết quả
          </button>
        )}
        {!game.trade && onUndo && (
          <button type="button" className="button-secondary mx-4 mb-3" onClick={onUndo}
            disabled={!hasHistory || playing || game.winnerId !== null}>
            <Undo2 size={16} aria-hidden="true" /> Hoàn tác
          </button>
        )}
        {game.trade && onlineClientCanAct === false
          ? <p className="p-3" role="status">Đang chờ {actor.name} phản hồi giao dịch.</p>
          : <TradeControls game={game} onAction={onAction} playing={playing} online={onlineClientCanAct !== undefined} />}
        {!game.trade && botTurn && <p role="status" className="bot-turn-status"><Bot size={15} aria-hidden="true" /> Bot đang chơi</p>}
        {auction && (
          <fieldset className="turn-controls auction-controls" disabled={playing || botTurn} aria-label="Đấu giá">
            <div className="purchase-offer" aria-live="polite">
              <strong>Đấu giá · {board[auction.index].name}</strong>
              <span>Giá cao nhất: {formatMoney(auction.highestBid)}</span>
              <span>Người giữ giá: {auction.highestBidderId === null ? 'Chưa có' : game.players[auction.highestBidderId].name}</span>
              <strong>Lượt trả giá của {actor.name}</strong>
              <span>Tiền mặt: {formatMoney(actor.cash)}</span>
            </div>
            {[1, 5, 10].map(multiplier => {
              const increment = BID_INCREMENT * multiplier
              const amount = auction.highestBid + increment
              return (
                <button key={increment} type="button" className="button-primary" disabled={amount > actor.cash}
                  onClick={() => onAction({ kind: 'placeBid', amount })}>
                  +{formatMoney(increment, true)}
                </button>
              )
            })}
            <button type="button" className="button-secondary" onClick={() => onAction({ kind: 'passBid' })}>Bỏ</button>
          </fieldset>
        )}
        {!winner && !auction && !game.trade && (
          <fieldset className="turn-controls" disabled={playing || botTurn || selectingTile} aria-label="Thao tác lượt chơi">
            {askingToBuy && (
              <div className="purchase-offer">
                <span><strong>{space.name}</strong> · {formatMoney(space.price)}</span>
                {!canBuy && <small>Tiền mặt chưa đủ để mua ô này.</small>}
              </div>
            )}
            <button type="button" className="button-primary roll-control" disabled={!canRoll} onClick={() => onAction({ kind: 'roll' })}>
              <Dices size={18} aria-hidden="true" /> Tung xúc xắc
            </button>
            <button type="button" className="button-secondary" disabled={!canBuy} onClick={() => onAction({ kind: 'buy' })}>
              <Banknote size={16} aria-hidden="true" /> Mua đất
            </button>
            <button type="button" className="button-secondary" disabled={!canEnd} onClick={() => onAction({ kind: 'endTurn' })}>
              <SkipForward size={16} aria-hidden="true" /> {askingToBuy ? 'Đấu giá' : game.extraRoll ? 'Tiếp tục lượt' : 'Qua lượt'}
            </button>
            {canLeaveJail && (
              <div className="jail-controls">
                <p className="player-action-hint">
                  Đã thử tung đôi {current.jailTurns}/3 lần.
                  {current.cash < JAIL_FINE && ' Tiền mặt chưa đủ để nộp phạt.'}
                </p>
                <button type="button" className="button-secondary" disabled={current.cash < JAIL_FINE} onClick={() => onAction({ kind: 'payJailFine' })}>
                  Nộp phạt {formatMoney(JAIL_FINE)}
                </button>
                <button type="button" className="button-secondary" disabled={!current.jailCards} onClick={() => onAction({ kind: 'useJailCard' })}>
                  <KeyRound size={16} aria-hidden="true" /> Dùng thẻ ({current.jailCards})
                </button>
              </div>
            )}
          </fieldset>
        )}

        <div className="current-player-assets" key={current.id}>
          <h3 className="player-heading-small">Tài sản đang sở hữu <span>{assetCount}</span></h3>
          <PropertyList game={game} playerId={current.id}
            manageable={!game.trade && !auction && !playing && !winner && !botTurn && !selectingTile && !current.bankrupt} onAction={onAction} />
        </div>
      </section>

      <details className="game-feed">
        <summary><Activity size={16} aria-hidden="true" /> Diễn biến
          <ChevronDown className="asset-chevron" size={16} aria-hidden="true" />
        </summary>
        <div className="game-feed-scroll" tabIndex={0}>
          {game.events.length === 0
            ? <p>Sẵn sàng tung xúc xắc.</p>
            : <ol>{[...game.events].reverse().map((event, index) => <li key={index}>{event}</li>)}</ol>}
        </div>
      </details>

      <section className="other-players" aria-labelledby="other-players-heading">
        <h2 id="other-players-heading" className="panel-heading">Người chơi khác</h2>
        {game.players.filter(player => player.id !== current.id).map(player => (
          <article className="other-player" key={player.id}>
            <PlayerOverview changes={changes} game={game} player={player} cash={cash[player.id]} color={tokenColors[player.id]} />
            {ownedProperties(game, player.id).length > 0 && (
              <details>
                <summary>
                  Tài sản đang sở hữu
                  <ChevronDown size={14} className="asset-chevron" aria-hidden="true" />
                </summary>
                <PropertyList game={game} playerId={player.id} manageable={false} onAction={onAction} />
              </details>
            )}
          </article>
        ))}
      </section>
    </aside>
  )
}
