import { describe, expect, it } from 'vitest'
import { initGame } from '../engine/gameEngine'
import { maxMillions, parseMillions, tradeFormError } from './tradeForm'

const million = 1_000_000

describe('Ô tiền giao dịch tính theo triệu đồng', () => {
  it('đổi số triệu nguyên sang đồng, ô trống là 0', () => {
    expect(parseMillions('50')).toBe(50 * million)
    expect(parseMillions(' 120 ')).toBe(120 * million)
    expect(parseMillions('')).toBe(0)
  })

  it('từ chối số lẻ, số âm và chữ', () => {
    for (const text of ['1.5', '-3', 'abc', '1e3']) expect(parseMillions(text)).toBeNaN()
  })

  it('mức tối đa làm tròn xuống theo triệu', () => {
    expect(maxMillions(962_500_000)).toBe(962)
  })
})

describe('Lỗi của đề nghị giao dịch', () => {
  const game = initGame(['An', 'Bình'], 1)
  game.properties[1] = { ownerId: 0, buildings: 0, mortgaged: false }
  game.properties[3] = { ownerId: 1, buildings: 0, mortgaged: false }
  const empty = { properties: [], cash: 0, jailCards: 0 }

  it('đề nghị hợp lệ không có lỗi', () => {
    expect(tradeFormError(game, { fromId: 0, toId: 1, give: { ...empty, cash: 50 * million }, take: { ...empty, properties: [3] } })).toBeNull()
  })

  it('báo bên chưa đưa gì', () => {
    expect(tradeFormError(game, { fromId: 0, toId: 1, give: empty, take: { ...empty, properties: [3] } }))
      .toBe('Mỗi bên cần đưa ít nhất một tài sản, khoản tiền hoặc thẻ ra tù.')
  })

  it('báo số tiền không hợp lệ', () => {
    expect(tradeFormError(game, { fromId: 0, toId: 1, give: { ...empty, cash: Number.NaN }, take: { ...empty, properties: [3] } }))
      .toBe('Số tiền phải là số triệu nguyên, không âm.')
  })

  it('báo người đưa không đủ tiền mặt', () => {
    expect(tradeFormError(game, { fromId: 0, toId: 1, give: { ...empty, properties: [1] }, take: { ...empty, cash: 2_000 * million } }))
      .toBe('Bình không đủ tiền mặt để đưa 2.000.000.000đ.')
  })

  it('báo không đủ thẻ ra tù', () => {
    expect(tradeFormError(game, { fromId: 0, toId: 1, give: { ...empty, jailCards: 1 }, take: { ...empty, properties: [3] } }))
      .toBe('An chỉ có 0 thẻ ra tù.')
  })
})
