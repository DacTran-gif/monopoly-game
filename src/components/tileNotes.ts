import { JAIL_FINE, START_SALARY } from '../data/boardData'
import type { BoardSpace, GameState } from '../engine/types'
import { formatMoney } from '../shared/money'

/** Một câu giải thích ô không mua được; ô mua được đã có bảng tiền thuê. */
export function tileNote(space: BoardSpace, game: GameState): string | undefined {
  switch (space.type) {
    case 'go': return `Đi qua hoặc dừng ở đây nhận ${formatMoney(START_SALARY)}.`
    case 'community_chest': return 'Dừng ở đây để rút một thẻ Khí Vận.'
    case 'chance': return 'Dừng ở đây để rút một thẻ Cơ Hội.'
    case 'tax': return `Dừng ở đây phải nộp thuế ${formatMoney(space.amount)} vào quỹ Bãi Đỗ Xe.`
    case 'jail': return `Chỉ đi ngang thì là thăm tù. Người ở tù ra bằng cách tung đôi, nộp ${formatMoney(JAIL_FINE)} hoặc dùng thẻ ra tù.`
    case 'free_parking': return `Dừng ở đây nhận cả quỹ, hiện có ${formatMoney(game.freeParkingPot)}.`
    case 'go_to_jail': return 'Dừng ở đây phải vào tù ngay, không đi qua Xuất Phát.'
  }
}
