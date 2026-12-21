import { palette } from '../shared/palette'

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const maxSeats = 6
export const validCode = (code: string) => code.length === 6 && [...code].every(c => alphabet.includes(c))

export function roomCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), byte => alphabet[byte % alphabet.length]).join('')
}

export interface Seat {
  id: string
  name: string
  color: string
  bot: boolean
}

export interface Member {
  id: string
  name: string
  color: string
  joined: number
  host: boolean
  bots: number
  started: Seat[] | null
}

export interface Room {
  code: string
  me: Member
}

export function validMember(member: Member) {
  return !!member && typeof member.id === 'string' && !!member.id
    && typeof member.name === 'string' && !!member.name.trim() && member.name.length <= 24
    && palette.some(c => c.value === member.color)
    && Number.isSafeInteger(member.joined) && typeof member.host === 'boolean'
    && Number.isInteger(member.bots) && member.bots >= 0 && member.bots < maxSeats
    && (member.started === null || (Array.isArray(member.started)
      && member.started.length >= 2 && member.started.length <= maxSeats
      && member.started.every(s => s && typeof s.id === 'string' && typeof s.name === 'string'
        && typeof s.bot === 'boolean' && palette.some(c => c.value === s.color))))
}

export function membersFromPresence(state: Record<string, Member[]>) {
  return Object.entries(state).flatMap(([id, entries]) => {
    const member = entries.filter(item => validMember(item) && item.id === id).at(-1)
    return member ? [member] : []
  }).sort((a, b) => a.joined - b.joined || a.id.localeCompare(b.id))
}

export function roomSeats(host: Member, members: Member[]): Seat[] {
  if (host.started) return host.started
  const seats: Seat[] = []
  function add(id: string, name: string, color: string, bot: boolean) {
    const free = palette.filter(c => !seats.some(s => s.color === c.value))
    seats.push({ id, name, bot, color: free.find(c => c.value === color)?.value ?? free[0].value })
  }
  add(host.id, host.name, host.color, false)
  for (const member of members) {
    if (seats.length >= maxSeats - host.bots) break
    if (!member.host) add(member.id, member.name, member.color, false)
  }
  for (let i = 1; i <= host.bots; i++) add(`bot-${i}`, `Bot ${i}`, '', true)
  return seats
}

export function parseRoom(raw: string | null, clientId: string): Room | null {
  try {
    const room = JSON.parse(raw ?? 'null')
    return room && typeof room === 'object' && typeof room.code === 'string' && validCode(room.code)
      && validMember(room.me) && room.me.id === clientId ? { code: room.code, me: room.me } : null
  } catch {
    return null
  }
}
