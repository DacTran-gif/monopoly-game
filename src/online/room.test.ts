import { describe, expect, it, vi } from 'vitest'
import { getClientId } from './client'
import { membersFromPresence, parseRoom, roomCode, roomSeats, validCode, type Member } from './room'

const member = (id: string, joined: number): Member => ({
  id, joined, name: id, host: false, bots: 0, started: null, color: '#aa3545',
})
const host = { ...member('An', 1), host: true }

describe('Phòng chờ', () => {
  it('sinh đúng sáu ký tự, loại bỏ ký tự dễ nhầm', () => {
    for (let i = 0; i < 100; i++) expect(roomCode()).toMatch(/^[A-HJ-NP-Z2-9]{6}$/)
    for (const value of ['ABCDE', 'ABCDEF2', 'OABCDE', '0ABCDE', 'IABCDE', '1ABCDE']) {
      expect(validCode(value)).toBe(false)
    }
  })

  it('nhận lại cùng clientId khi đọc lại bộ nhớ trình duyệt', () => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: store.get.bind(store), setItem: store.set.bind(store) })
    try {
      const id = getClientId()
      expect(getClientId()).toBe(id)
      store.clear()
      expect(getClientId()).not.toBe(id)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('gộp kết nối trùng, giữ thứ tự và bỏ dữ liệu sai', () => {
    const guest = member('Bình', 2)
    expect(membersFromPresence({
      Bình: [guest, guest], An: [host], sai: [guest], Chi: [{ ...member('Chi', 3), bots: -1 }],
    })).toEqual([host, guest])
  })

  it('giới hạn sáu ghế gồm bot và chọn màu khác khi trùng', () => {
    const people = Array.from({ length: 7 }, (_, i) => member(String(i), i + 2))
    const seats = roomSeats({ ...host, bots: 2 }, people)
    expect(seats).toHaveLength(6)
    expect(seats[0].id).toBe(host.id)
    expect(seats.filter(s => s.bot)).toHaveLength(2)
    expect(new Set(seats.map(s => s.color)).size).toBe(6)
  })

  it('giữ nguyên ghế đã chốt khi mất kết nối hoặc có người vào sau', () => {
    const started = roomSeats(host, [member('Bình', 2)])
    expect(roomSeats({ ...host, started }, [member('Chi', 3)])).toEqual(started)
  })
})

describe('Nhớ phòng cũ', () => {
  const room = { code: 'ABCDEF', me: { ...host, id: 'An' } }

  it('đọc lại phòng của đúng máy này', () => {
    expect(parseRoom(JSON.stringify(room), 'An')).toEqual(room)
  })

  it('bỏ qua bản ghi trống, hỏng, sai kiểu hoặc của máy khác', () => {
    const invalid = [
      null, '{', '42', 'null',
      JSON.stringify({ ...room, code: 'ABCDE' }),
      JSON.stringify({ ...room, me: { ...room.me, name: '' } }),
      JSON.stringify({ code: 'ABCDEF' }),
    ]
    for (const raw of invalid) expect(parseRoom(raw, 'An')).toBeNull()
    expect(parseRoom(JSON.stringify(room), 'Binh')).toBeNull()
  })
})
