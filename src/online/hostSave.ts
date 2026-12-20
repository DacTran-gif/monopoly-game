import { loadSession, saveSession, type Session } from '../savedGame'
import type { Room } from './room'

// Dùng chung phiên bản bản lưu, tách khóa để không ghi đè ván trên máy.
function roomKey(room: Room) {
  return `monopoly_host_${room.code}_${room.me.id}`
}

export function loadHost(room: Room) {
  return loadSession({ getItem: () => localStorage.getItem(roomKey(room)) })
}

export function saveHost(room: Room, session: Session) {
  return saveSession(session, { setItem: (_, data) => localStorage.setItem(roomKey(room), data) })
}
