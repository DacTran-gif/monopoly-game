import rongVang from '../assets/mascots/rong-vang.svg'
import ruaThan from '../assets/mascots/rua-than.svg'
import hoCon from '../assets/mascots/ho-con.svg'
import trauVang from '../assets/mascots/trau-vang.svg'
import meoThanTai from '../assets/mascots/meo-than-tai.svg'
import caChep from '../assets/mascots/ca-chep.svg'
import gaTrong from '../assets/mascots/ga-trong.svg'
import voiBanDon from '../assets/mascots/voi-ban-don.svg'
import { palette } from './palette'

export interface Character {
  color: string
  name: string
  emoji: string
  /** URL ảnh SVG của linh vật (có thể là data URI). */
  art: string
}

/** Linh vật Việt Nam, mỗi linh vật gắn với một màu quân theo thứ tự `palette`. */
const mascots = [
  { name: 'Rồng Vàng', emoji: '🐉', art: rongVang },
  { name: 'Rùa Thần', emoji: '🐢', art: ruaThan },
  { name: 'Hổ Con', emoji: '🐯', art: hoCon },
  { name: 'Trâu Vàng', emoji: '🐃', art: trauVang },
  { name: 'Mèo Thần Tài', emoji: '😺', art: meoThanTai },
  { name: 'Cá Chép', emoji: '🐟', art: caChep },
  { name: 'Gà Trống', emoji: '🐓', art: gaTrong },
  { name: 'Voi Bản Đôn', emoji: '🐘', art: voiBanDon },
] as const

export const characters: readonly Character[] = palette.map((item, index) => ({ color: item.value, ...mascots[index] }))

export function characterOf(color: string): Character | undefined {
  const key = color.toLowerCase()
  return characters.find(character => character.color === key)
}
