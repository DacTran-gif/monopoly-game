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
