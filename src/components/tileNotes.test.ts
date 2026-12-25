import { expect, it } from 'vitest'
import { board } from '../data/boardData'
import { initGame } from '../engine/gameEngine'
import { tileNote } from './tileNotes'

it('giải thích ô đặc biệt bằng tiếng Việt, kèm quỹ Bãi Đỗ Xe hiện có', () => {
  const game = initGame(['An', 'Bình'], 1)
  game.freeParkingPot = 45_000_000
  expect(tileNote(board[0], game)).toBe('Đi qua hoặc dừng ở đây nhận 100.000.000đ.')
  expect(tileNote(board[2], game)).toBe('Dừng ở đây để rút một thẻ Khí Vận.')
  expect(tileNote(board[7], game)).toBe('Dừng ở đây để rút một thẻ Cơ Hội.')
  expect(tileNote(board[4], game)).toBe('Dừng ở đây phải nộp thuế 100.000.000đ vào quỹ Bãi Đỗ Xe.')
  expect(tileNote(board[10], game)).toBe('Chỉ đi ngang thì là thăm tù. Người ở tù ra bằng cách tung đôi, nộp 100.000.000đ hoặc dùng thẻ ra tù.')
  expect(tileNote(board[20], game)).toBe('Dừng ở đây nhận cả quỹ, hiện có 45.000.000đ.')
  expect(tileNote(board[30], game)).toBe('Dừng ở đây phải vào tù ngay, không đi qua Xuất Phát.')
  expect(tileNote(board[1], game)).toBeUndefined()
})
