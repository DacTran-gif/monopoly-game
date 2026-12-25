import { isValidTrade } from '../engine/gameEngine'
import type { GameState, TradeOffer, TradeSide } from '../engine/types'
import { formatMoney } from '../shared/money'

const million = 1_000_000

/** Ô tiền giao dịch nhập theo triệu đồng: chỉ nhận số triệu nguyên, ô trống là 0. */
export function parseMillions(text: string): number {
  const value = text.trim()
  if (value === '') return 0
  return /^\d+$/.test(value) ? Number(value) * million : Number.NaN
}

/** Số triệu tối đa có thể đưa, làm tròn xuống. */
export function maxMillions(cash: number): number {
  return Math.floor(cash / million)
}

function sideError(game: GameState, ownerId: number, side: TradeSide): string | null {
  const owner = game.players[ownerId]
  if (!Number.isSafeInteger(side.cash) || side.cash < 0) return 'Số tiền phải là số triệu nguyên, không âm.'
  if (side.cash > owner.cash) return `${owner.name} không đủ tiền mặt để đưa ${formatMoney(side.cash)}.`
  if (side.jailCards > owner.jailCards) return `${owner.name} chỉ có ${owner.jailCards} thẻ ra tù.`
  return null
}

/** Lý do đề nghị giao dịch không gửi được, hoặc null nếu hợp lệ. */
export function tradeFormError(game: GameState, offer: TradeOffer): string | null {
  const error = sideError(game, offer.fromId, offer.give) ?? sideError(game, offer.toId, offer.take)
  if (error) return error
  const empty = (side: TradeSide) => side.properties.length === 0 && side.cash === 0 && side.jailCards === 0
  if (empty(offer.give) || empty(offer.take)) return 'Mỗi bên cần đưa ít nhất một tài sản, khoản tiền hoặc thẻ ra tù.'
  return isValidTrade(game, offer) ? null : 'Đề nghị này không hợp lệ ở lượt hiện tại.'
}
