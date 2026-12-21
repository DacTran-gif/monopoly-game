import { winNetWorth } from './data/boardData'
import { calculateNetWorth } from './engine/gameEngine'
import type { GameState, Player } from './engine/types'
import { formatBillions } from './shared/money'

export interface Standing {
  rank: number
  player: Player
  netWorth: number
  properties: number
  hotels: number
}

/** Người thắng đứng đầu, sau đó theo tổng tài sản (bằng nhau thì người ngồi trước), người phá sản cuối cùng. */
export function standings(game: GameState): Standing[] {
  const rows = game.players.map(player => {
    const owned = Object.values(game.properties).filter(asset => asset?.ownerId === player.id)
    return {
      player,
      netWorth: calculateNetWorth(game, player.id),
      properties: owned.length,
      hotels: owned.filter(asset => asset!.buildings === 5).length,
    }
  })
  const order = (row: typeof rows[number]) => (row.player.id === game.winnerId ? 0 : row.player.bankrupt ? 2 : 1)
  return rows
    .sort((a, b) => order(a) - order(b) || (order(a) === 1 ? b.netWorth - a.netWorth : 0) || a.player.id - b.player.id)
    .map((row, index) => ({ rank: index + 1, ...row }))
}

export function winHeadline(game: GameState): string {
  const winner = game.players[game.winnerId ?? game.currentPlayer]
  if (game.players.filter(player => !player.bankrupt).length === 1) return 'Người cuối cùng chưa phá sản'
  const target = winNetWorth(game.players.length)
  return calculateNetWorth(game, winner.id) >= target ? `Chạm mốc ${formatBillions(target)}` : 'Hết giờ'
}

export function winSummary({ netWorth, properties, hotels }: Pick<Standing, 'netWorth' | 'properties' | 'hotels'>): string {
  const parts = [properties && `${properties} ô tài sản`, hotels && `${hotels} khách sạn`].filter(Boolean)
  return `Tổng tài sản ${formatBillions(netWorth, 2)}${parts.length ? ` với ${parts.join(' và ')}` : ''}.`
}

/** Số vòng của từng mốc trong lịch sử: 0 là lúc bắt đầu, k là cuối vòng k. */
export function historyRounds(game: GameState): number[] {
  const expected = game.winnerId === null ? game.round : game.round + 1
  const offset = expected - game.worthHistory.length
  return game.worthHistory.map((_, index) => index + offset)
}

function roundRange(from: number, to: number) {
  if (from === to) return `ở vòng ${from}`
  if (to === from + 1) return `ở vòng ${from} và ${to}`
  return `từ vòng ${from} đến vòng ${to}`
}

/** Câu kể ai dẫn đầu qua các vòng, để người không xem được biểu đồ vẫn nắm diễn biến. */
export function leadSummary(game: GameState): string {
  if (game.worthHistory.length < 2) return ''
  const rounds = historyRounds(game)
  const segments: { leader: number; from: number; to: number }[] = []
  game.worthHistory.forEach((worth, index) => {
    if (rounds[index] === 0) return
    const leader = worth.indexOf(Math.max(...worth))
    const last = segments.at(-1)
    if (last?.leader === leader) last.to = rounds[index]
    else segments.push({ leader, from: rounds[index], to: rounds[index] })
  })
  if (segments.length === 0) return ''
  const name = (id: number) => game.players[id].name
  const final = segments.at(-1)!
  if (segments.length === 1) return `${name(final.leader)} dẫn đầu từ vòng ${final.from} tới cuối ván.`
  if (segments.length > 4) {
    return `Ngôi đầu đổi chủ ${segments.length - 1} lần. ${name(final.leader)} dẫn từ vòng ${final.from} tới cuối ván.`
  }
  const earlier = segments.slice(0, -1).map(({ leader, from, to }) => `${name(leader)} dẫn ${roundRange(from, to)}`)
  const finalFrom = final.from === final.to ? `ở vòng ${final.from}` : `từ vòng ${final.from}`
  return `${earlier.join(', ')}. ${name(final.leader)} vượt lên ${finalFrom} và giữ ngôi đầu tới cuối ván.`
}

export function formatDuration(ms: number): string {
  const minutes = Math.floor(ms / 60_000)
  if (minutes < 1) return 'Dưới 1 phút'
  const hours = Math.floor(minutes / 60)
  if (hours === 0) return `${minutes} phút`
  return minutes % 60 ? `${hours} giờ ${minutes % 60} phút` : `${hours} giờ`
}

