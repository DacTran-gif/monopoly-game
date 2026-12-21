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

  it('màu lạ không có linh vật', () => {
    expect(characterOf('#123456')).toBeUndefined()
  })
})
