import { Banknote, Bot, ChevronDown, Dices, House, Hotel, KeyRound, Landmark, MapPin, SkipForward, Trophy } from 'lucide-react'
import { board, JAIL_FINE, WIN_NET_WORTH } from '../data/boardData'
import {
  buildHouse, buyProperty, calculateNetWorth, endTurn, mortgageProperty, payJailFine,
  rollDiceAndMove, sellHouse, unmortgageProperty, useJailCard,
} from '../engine/gameEngine'
import type { GameState, Ownership, Player, Property } from '../engine/types'
import { formatMoney } from './money'
import './player-panel.css'

type GameAction = (state: GameState) => GameState

interface PlayerPanelProps {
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
  const build: GameAction = state => buildHouse(state, index)
  const sell: GameAction = state => sellHouse(state, index)
  const finance: GameAction = ownership.mortgaged
    ? state => unmortgageProperty(state, index)
    : state => mortgageProperty(state, index)
  const buildAvailable = space.type === 'property' && build(game) !== game
  const sellAvailable = ownership.buildings > 0 && sell(game) !== game
  const financeAvailable = finance(game) !== game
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

function PlayerOverview({ game, player, color }: { game: GameState; player: Player; color: string }) {
  const netWorth = calculateNetWorth(game, player.id)
  return (
    <div className="player-overview">
      <div className="player-identity">
        <span className="panel-token" style={{ backgroundColor: color }} aria-hidden="true">
          {player.id + 1}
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
          <span>Tiền mặt</span>
          <strong>{formatMoney(player.cash)}</strong>
        </div>
      </div>
      <div className="player-wealth">
        <div>
          <span>Tổng tài sản</span>
          <strong>{formatMoney(netWorth)}</strong>
        </div>
        <div className="player-wealth-progress">
          <progress value={Math.min(netWorth, WIN_NET_WORTH)} max={WIN_NET_WORTH}
            aria-label={`Tiến độ của ${player.name} tới mốc thắng 3 tỷ đồng`}
            aria-valuetext={`${formatMoney(netWorth)} trên ${formatMoney(WIN_NET_WORTH)}`} />
          <span aria-hidden="true">Mục tiêu 3 tỷ</span>
        </div>
      </div>
    </div>
  )
}

export function PlayerPanel({ game, tokenColors, onAction }: PlayerPanelProps) {
  const winner = game.players.find(player => player.id === game.winnerId)
  const current = winner ?? game.players[game.currentPlayer]
  const botTurn = !winner && current.kind === 'bot'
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
        </h2>
        <PlayerOverview game={game} player={current} color={tokenColors[current.id]} />

        {botTurn && <p role="status" className="bot-turn-status"><Bot size={15} aria-hidden="true" /> Bot đang chơi</p>}
        {!winner && (
          <fieldset className="turn-controls" disabled={botTurn || selectingTile} aria-label="Thao tác lượt chơi">
            {askingToBuy && (
              <div className="purchase-offer">
                <span><strong>{space.name}</strong> · {formatMoney(space.price)}</span>
                {!canBuy && <small>Tiền mặt chưa đủ để mua ô này.</small>}
              </div>
            )}
            <button type="button" className="button-primary roll-control" disabled={!canRoll} onClick={() => onAction(rollDiceAndMove)}>
              <Dices size={18} aria-hidden="true" /> Tung xúc xắc
            </button>
            <button type="button" className="button-secondary" disabled={!canBuy} onClick={() => onAction(buyProperty)}>
              <Banknote size={16} aria-hidden="true" /> Mua đất
            </button>
            <button type="button" className="button-secondary" disabled={!canEnd} onClick={() => onAction(endTurn)}>
              <SkipForward size={16} aria-hidden="true" /> {game.extraRoll ? 'Tiếp tục lượt' : 'Qua lượt'}
            </button>
            {canLeaveJail && (
              <div className="jail-controls">
                <p className="player-action-hint">
                  Đã thử tung đôi {current.jailTurns}/3 lần.
                  {current.cash < JAIL_FINE && ' Tiền mặt chưa đủ để nộp phạt.'}
                </p>
                <button type="button" className="button-secondary" disabled={current.cash < JAIL_FINE} onClick={() => onAction(payJailFine)}>
                  Nộp phạt {formatMoney(JAIL_FINE)}
                </button>
                <button type="button" className="button-secondary" disabled={!current.jailCards} onClick={() => onAction(useJailCard)}>
                  <KeyRound size={16} aria-hidden="true" /> Dùng thẻ ({current.jailCards})
                </button>
              </div>
            )}
          </fieldset>
        )}

        <div className="current-player-assets" key={current.id}>
          <h3 className="player-heading-small">Tài sản đang sở hữu <span>{assetCount}</span></h3>
          <PropertyList game={game} playerId={current.id}
            manageable={!winner && !botTurn && !selectingTile && !current.bankrupt} onAction={onAction} />
        </div>
      </section>

      <section className="other-players" aria-labelledby="other-players-heading">
        <h2 id="other-players-heading" className="panel-heading">Người chơi khác</h2>
        {game.players.filter(player => player.id !== current.id).map(player => (
          <article className="other-player" key={player.id}>
            <PlayerOverview game={game} player={player} color={tokenColors[player.id]} />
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
