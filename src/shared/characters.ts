import { palette } from './palette'

export interface Character {
  color: string
  name: string
  emoji: string
}

/** Linh vật Việt Nam, mỗi linh vật gắn với một màu quân theo thứ tự `palette`. */
const mascots = [
  { name: 'Rồng Vàng', emoji: '🐉' },
  { name: 'Rùa Thần', emoji: '🐢' },
  { name: 'Hổ Con', emoji: '🐯' },
  { name: 'Trâu Vàng', emoji: '🐃' },
  { name: 'Mèo Thần Tài', emoji: '😺' },
  { name: 'Cá Chép', emoji: '🐟' },
  { name: 'Gà Trống', emoji: '🐓' },
  { name: 'Voi Bản Đôn', emoji: '🐘' },
] as const

export const characters: readonly Character[] = palette.map((item, index) => ({ color: item.value, ...mascots[index] }))

export function characterOf(color: string): Character | undefined {
  const key = color.toLowerCase()
  return characters.find(character => character.color === key)
}
