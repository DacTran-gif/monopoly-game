import { describe, expect, it } from 'vitest'
import { formatBillions, formatClock, formatMoney } from './money'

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

describe('formatBillions', () => {
  it('ghi mốc tiền theo tỷ với dấu phẩy thập phân', () => {
    expect(formatBillions(1_800_000_000)).toBe('1,8 tỷ')
    expect(formatBillions(2_500_000_000)).toBe('2,5 tỷ')
    expect(formatBillions(1_000_000_000)).toBe('1 tỷ')
  })
})

describe('formatClock', () => {
  it('ghi phút và giây, làm tròn lên để không hiện 00:00 khi còn giờ', () => {
    expect(formatClock(31 * 60_000 + 24_000)).toBe('31:24')
    expect(formatClock(5_000)).toBe('00:05')
    expect(formatClock(400)).toBe('00:01')
    expect(formatClock(0)).toBe('00:00')
    expect(formatClock(-3_000)).toBe('00:00')
  })

  it('thêm giờ khi từ 60 phút trở lên', () => {
    expect(formatClock(60 * 60_000)).toBe('1:00:00')
  })
})
