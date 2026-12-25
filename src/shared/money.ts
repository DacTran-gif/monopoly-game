const wholeVnd = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 })
const compactNumber = new Intl.NumberFormat('en', {
  maximumFractionDigits: 1,
  useGrouping: false,
})

const units = [[1_000_000_000, 'tỷ'], [1_000_000, 'tr'], [1_000, 'k']] as const

export function formatMoney(amount: number, compact = false): string {
  if (compact) {
    const unit = units.find(([scale]) => Math.abs(amount) >= scale)
    if (unit) return `${compactNumber.format(amount / unit[0])}${unit[1]}`
  }
  return `${wholeVnd.format(amount)}đ`
}

/** Số tiền theo tỷ với dấu phẩy thập phân, ví dụ 1,8 tỷ hoặc 2,52 tỷ. */
export function formatBillions(amount: number, fractionDigits = 1): string {
  const format = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: fractionDigits })
  return `${format.format(amount / 1_000_000_000)} tỷ`
}

/** Đồng hồ đếm ngược dạng mm:ss, hoặc h:mm:ss khi từ một giờ trở lên. */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = String(Math.floor(total / 60) % 60).padStart(2, '0')
  const seconds = String(total % 60).padStart(2, '0')
  return hours > 0 ? `${hours}:${minutes}:${seconds}` : `${minutes}:${seconds}`
}
