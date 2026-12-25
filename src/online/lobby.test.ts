import { describe, expect, it } from 'vitest'
import { inviteText, seatTags } from './lobby'
import type { Seat } from './room'

const seat = (id: string, bot = false): Seat => ({ id, name: id, color: '#aa3545', bot })
const ctx = { meId: 'me', hostId: 'me', connected: new Set(['me', 'guest']) }

describe('Phòng chờ', () => {
  it('chủ phòng là mình có nhãn Chủ phòng và Bạn', () => {
    expect(seatTags(seat('me'), ctx)).toEqual(['Chủ phòng', 'Bạn'])
  })

  it('bot không có nhãn vì tên đã là Bot N, và không bao giờ mất kết nối', () => {
    expect(seatTags(seat('bot-1', true), ctx)).toEqual([])
  })

  it('khách đang kết nối không có nhãn', () => {
    expect(seatTags(seat('guest'), ctx)).toEqual([])
  })

  it('khách không còn trong presence thì mất kết nối', () => {
    expect(seatTags(seat('gone'), ctx)).toEqual(['Mất kết nối'])
  })

  it('chủ phòng rời thì có cả nhãn Chủ phòng và Mất kết nối', () => {
    expect(seatTags(seat('host'), { meId: 'guest', hostId: 'host', connected: new Set(['guest']) })).toEqual(['Chủ phòng', 'Mất kết nối'])
  })

  it('lời mời có tên trò chơi và mã phòng', () => {
    expect(inviteText('ABC234')).toBe('Vào chơi Cờ Tỷ Phú Việt Nam với mình! Mã phòng: ABC234')
  })
})
