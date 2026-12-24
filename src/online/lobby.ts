import type { Seat } from './room'

export interface SeatContext {
  meId: string
  hostId?: string
  /** Id các thành viên đang có mặt trong phòng (presence). */
  connected: ReadonlySet<string>
}

/** Nhãn của một ghế trong phòng chờ, theo thứ tự: Chủ phòng, Bạn, Bot, Mất kết nối. */
export function seatTags(seat: Seat, { meId, hostId, connected }: SeatContext): string[] {
  const tags: string[] = []
  if (seat.id === hostId) tags.push('Chủ phòng')
  if (seat.id === meId) tags.push('Bạn')
  if (seat.bot) tags.push('Bot')
  else if (!connected.has(seat.id)) tags.push('Mất kết nối')
  return tags
}

/** Lời mời gửi kèm mã phòng khi chia sẻ. */
export function inviteText(code: string) {
  return `Vào chơi Cờ Tỷ Phú Việt Nam với mình! Mã phòng: ${code}`
}
