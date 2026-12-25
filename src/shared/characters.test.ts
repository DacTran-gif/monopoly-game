import { describe, expect, it } from 'vitest'
import { characterOf, characters } from './characters'
import { palette } from './palette'

describe('Linh vật', () => {
  it('mỗi màu quân có đúng một linh vật, theo thứ tự bảng màu', () => {
    expect(characters.map(c => c.color)).toEqual(palette.map(p => p.value))
    expect(new Set(characters.map(c => c.name)).size).toBe(8)
    expect(characters.every(c => !('emoji' in c))).toBe(true)
  })

  it('tra linh vật theo màu, không phân biệt hoa thường', () => {
    expect(characterOf('#AA3545')?.name).toBe('Rồng Vàng')
    expect(characterOf('#2a5eb2')?.name).toBe('Rùa Thần')
    expect(characterOf('#485766')?.name).toBe('Voi Bản Đôn')
  })

  it('mỗi linh vật có một ảnh SVG riêng', () => {
    expect(new Set(characters.map(c => c.art)).size).toBe(8)
    for (const c of characters) expect(c.art).toMatch(/^data:image\/svg\+xml|\.svg$/)
  })

  it('mọi ảnh linh vật dùng khung 100×120 và viền nâu', () => {
    const files = import.meta.glob<string>('../assets/mascots/*.svg', { query: '?raw', import: 'default', eager: true })
    expect(Object.keys(files).map(f => f.replace(/^.*\/|\.svg$/g, '')).sort()).toEqual(
      ['ca-chep', 'ga-trong', 'ho-con', 'meo-than-tai', 'rong-vang', 'rua-than', 'trau-vang', 'voi-ban-don'])
    for (const [name, svg] of Object.entries(files)) {
      expect(svg, name).toContain('viewBox="0 0 100 120"')
      expect(svg, name).toContain('stroke="#3a220c"')
    }
  })

  it('màu lạ không có linh vật', () => {
    expect(characterOf('#123456')).toBeUndefined()
  })
})
