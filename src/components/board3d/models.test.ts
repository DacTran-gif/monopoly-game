import { expect, it } from 'vitest'
import { board } from '../../data/boardData'
import { flag, hotel, landmark, modelForTile, pawn, town, village } from './models'

const color = '#2476aa'
const model = (index: number, buildings?: number) =>
  modelForTile(
    board[index],
    buildings === undefined ? undefined : { ownerId: 1, buildings, mortgaged: false },
    color,
    35,
    50,
    80,
  )

it('dựng được cả 40 ô và các cấp công trình với tọa độ hữu hạn', () => {
  for (const space of board) {
    for (const level of space.type === 'property' ? [undefined, 0, 1, 2, 3, 4, 5] : [undefined]) {
      const parts = model(space.index, level)
      expect(parts.length).toBeGreaterThan(0)
      expect(parts.every((p) => p.faces.length > 0)).toBe(true)
      expect(JSON.stringify(parts)).not.toMatch(/NaN|undefined|Infinity/)
    }
  }
})

it('chỉ cắm cờ nhà cổ khi ô có chủ', () => {
  expect(model(1)).toEqual(village('bac', 35, undefined, 0))
  expect(model(1, 0)).toEqual([...model(1), ...flag(35, color)])
})

it('cấp 5 ở Hồ Hoàn Kiếm dựng Tháp Rùa, ở Đà Nẵng dựng khách sạn', () => {
  expect(model(37, 5)).toEqual([...landmark('hoankiem', 43, -90), ...flag(43, color)])
  expect(model(26, 5)).toEqual(hotel(35, color))
})

it('hai nhà có một thân nhà phố, bốn nhà có hai thân nhà phố', () => {
  for (const [level, count] of [
    [2, 1],
    [4, 2],
  ]) {
    const parts = model(26, level)
    expect(parts).toEqual(town(level, 35, color))
    expect(
      parts.filter((p) =>
        p.faces.some((face) => String(face.style.background).includes('repeating-linear-gradient')),
      ),
    ).toHaveLength(count)
  }
})

it('quân có ảnh linh vật dựng tượng trên đế màu', () => {
  const art = "data:image/svg+xml,%3csvg%20a='1'%3e"
  const [, figure] = pawn(50, 82, '#aa3545', 60, art)
  const [, plain] = pawn(50, 82, '#aa3545', 60)
  expect(figure.faces).toHaveLength(2)
  expect(String(figure.faces[1].style.background)).toContain(`url("${art}")`)
  expect(String(figure.faces[0].style.background)).toContain('#aa3545')
  expect(parseFloat(String(figure.style.width))).toBeGreaterThan(parseFloat(String(plain.style.width)))
  expect(plain.faces).toHaveLength(4)
  expect(JSON.stringify(pawn(50, 82, '#aa3545', 60, art))).not.toMatch(/NaN|undefined|Infinity/)
})
