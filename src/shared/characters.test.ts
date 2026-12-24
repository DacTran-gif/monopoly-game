import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { characterOf, characters } from './characters'
import { palette } from './palette'

describe('Linh vật', () => {
  it('mỗi màu quân có đúng một linh vật, theo thứ tự bảng màu', () => {
    expect(characters.map(c => c.color)).toEqual(palette.map(p => p.value))
    expect(new Set(characters.map(c => c.name)).size).toBe(8)
    expect(new Set(characters.map(c => c.emoji)).size).toBe(8)
  })

  it('tra linh vật theo màu, không phân biệt hoa thường', () => {
    expect(characterOf('#AA3545')).toMatchObject({ name: 'Rồng Vàng', emoji: '🐉' })
    expect(characterOf('#2a5eb2')?.name).toBe('Rùa Thần')
    expect(characterOf('#485766')?.emoji).toBe('🐘')
  })

  it('mỗi linh vật có một ảnh SVG riêng', () => {
    expect(new Set(characters.map(c => c.art)).size).toBe(8)
    for (const c of characters) expect(c.art).toMatch(/^data:image\/svg\+xml|\.svg$/)
  })

  it('mọi ảnh linh vật dùng khung 100×120 và viền nâu', () => {
    for (const name of ['rong-vang', 'rua-than', 'ho-con', 'trau-vang', 'meo-than-tai', 'ca-chep', 'ga-trong', 'voi-ban-don']) {
      const svg = readFileSync(new URL(`../assets/mascots/${name}.svg`, import.meta.url), 'utf8')
      expect(svg, name).toContain('viewBox="0 0 100 120"')
      expect(svg, name).toContain('stroke="#3a220c"')
    }
  })

  it('màu lạ không có linh vật', () => {
    expect(characterOf('#123456')).toBeUndefined()
  })
})
