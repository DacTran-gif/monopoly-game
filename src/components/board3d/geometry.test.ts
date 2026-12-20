import { describe, expect, it } from 'vitest'
import { box, contact, flat, front, gable, shade, sign, sprite } from './geometry'

const wall = '#ddbd74'
const roof = '#a8472d'
const house = (height: number) => box(1, 2, 30, 20, height, 0, wall, roof, 4)
const billboard = sprite('50%', '80%', 8, 12, 3, -90, [{ style: { color: wall }, text: 'P' }])

describe('Khối CSS 3D', () => {
  it('dựng nóc và bốn mặt bên cho mọi chiều cao dương', () => {
    expect(house(0.5).faces).toHaveLength(5)
    expect(house(10).faces).toHaveLength(5)
    expect(house(0).faces).toHaveLength(1)
    expect(flat(0, 0, 12, 10, 0, wall).faces).toHaveLength(1)
    expect(shade('#808080', -0.5)).toBe('#404040')
    expect(house(10).faces[1].style.background).toContain('repeating-linear-gradient')
  })

  it('dựng mái sáu mặt, hai đầu hồi đa giác và bờ nóc', () => {
    const parts = gable(0, 0, 30, 20, 10, 8, roof, wall, 3)
    expect(parts).toHaveLength(2)
    expect(parts[0].faces).toHaveLength(6)
    expect(parts[1].faces).toHaveLength(5)
    for (const face of parts[0].faces.slice(4)) {
      expect(face.style.clipPath).toMatch(/^polygon\(0 0,( \d+(\.\d+)?% \d+(\.\d+)?%,){5} 0 100%\)$/)
    }
  })

  it('xoay ngược quanh chân bằng biến CSS của bàn cờ', () => {
    expect(billboard.style.transformOrigin).toBe('50% 100%')
    expect(billboard.style.transform).toBe(
      'translate(-50%,-100%) translateZ(3px) rotateZ(calc(-1deg * (var(--spin) + -90))) rotateX(calc(-1deg * var(--tilt)))',
    )
    expect(billboard.faces[0].text).toBe('P')
  })

  it('không sinh giá trị CSS không xác định hoặc vô hạn', () => {
    const parts = [
      house(10),
      billboard,
      contact(0, 0, 20, 10),
      front(1, 2, 3, 4, 0, wall),
      sign(0, 0, 12, 5, 2, roof, 'THUẾ', 4, wall),
      ...gable(0, 0, 30, 20, 10, 8, roof, wall, 3, '#8a3520'),
      ...gable(0, 0, 0, 0, 0, 0, roof, wall, 0),
    ]
    for (const part of parts) {
      for (const { style } of [part, ...part.faces]) {
        expect(Object.values(style).map(String).join(' ')).not.toMatch(/NaN|undefined|Infinity/)
      }
    }
  })
})
