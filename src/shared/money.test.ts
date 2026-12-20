import { describe, expect, it } from 'vitest'
import { formatMoney } from './money'

describe('formatMoney', () => {
  it('ghi số tiền đầy đủ với chữ đ liền sau số', () => {
    expect(formatMoney(100_000_000)).toBe('100.000.000đ')
  })

  it('rút gọn số tiền theo triệu', () => {
    expect(formatMoney(100_000_000, true)).toBe('100tr')
  })

  it('giữ phần thập phân khi rút gọn theo tỷ', () => {
    expect(formatMoney(1_500_000_000, true)).toBe('1.5tỷ')
  })
})
