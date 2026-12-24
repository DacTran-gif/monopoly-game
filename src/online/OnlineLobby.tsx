import type { BotSpeed } from '../animation/botSpeed'
import { OnlineGame, type Handlers } from './OnlineGame'
import { hostPresent, initialSession } from './protocol'
import { saveHost } from './hostSave'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Copy, Minus, Plus, Share2 } from 'lucide-react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { getClient, getClientId } from './client'
import { MascotIcon } from '../components/MascotIcon'
import { HomeFrame } from '../components/HomeFrame'
import { inviteText, seatTags } from './lobby'
import './lobby.css'
import { maxSeats, membersFromPresence, parseRoom, roomSeats, type Member, type Room, type Seat } from './room'

const roomKey = 'monopoly_online_room_v1'
const lastRoomKey = 'monopoly_last_room_v1'

function readRoom(storage: Storage, key: string) {
  try {
    return parseRoom(storage.getItem(key), getClientId())
  } catch {
    return null
  }
}

/** Phòng của thẻ đang mở, dùng để tự vào lại khi tải lại trang. */
export function restoreRoom(): Room | null {
  return readRoom(sessionStorage, roomKey)
}

/** Phòng gần nhất trên trình duyệt này, kể cả khi đã rời phòng. */
export function lastRoom(): Room | null {
  return readRoom(localStorage, lastRoomKey)
}

export function saveRoom(room: Room) {
  try {
    const data = JSON.stringify(room)
    sessionStorage.setItem(roomKey, data)
    localStorage.setItem(lastRoomKey, data)
    return true
  } catch {
    return false
  }
}

interface WaitingRoomProps {
  room: Room
  onExit: () => void
  botSpeed: BotSpeed
  /** Thanh đầu trang, chỉ hiện khi ván đã bắt đầu. */
  header: ReactNode
  /** Nút âm thanh và tốc độ bot trong phòng chờ. */
  toolbar: ReactNode
}

export function WaitingRoom({ room, onExit, botSpeed, header, toolbar }: WaitingRoomProps) {
  const handlers = useRef<Handlers | null>(null)
  const [roster, setRoster] = useState<Seat[] | null>(room.me.started)
  const [generation, setGeneration] = useState(0)
  const [channel, setChannel] = useState<RealtimeChannel | null>(null)
  const latest = useRef(room.me)
  const [members, setMembers] = useState<Member[]>([])
  const [status, setStatus] = useState('Đang kết nối…')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { code, me } = room

  useEffect(() => {
    let disposed = false
    let disconnect: (() => void) | undefined
    const unavailable = () => {
      if (!disposed) setStatus('Chưa kết nối được với phòng. Hãy kiểm tra mạng rồi thử lại.')
    }
    getClient().then(client => {
      if (disposed) return
      const connection = client.channel(`room:${code}`, { config: { presence: { key: me.id } } })
      setChannel(connection)
      disconnect = () => { void client.removeChannel(connection) }
      connection
        .on('broadcast', { event: 'action' }, ({ payload }) => !disposed && handlers.current?.action(payload))
        .on('broadcast', { event: 'state' }, ({ payload }) => !disposed && handlers.current?.state(payload))
        .on('broadcast', { event: 'sync' }, () => !disposed && handlers.current?.sync())
        .on('presence', { event: 'sync' }, () => {
          if (disposed) return
          const people = membersFromPresence(connection.presenceState<Member>())
          setMembers(people)
          const started = people.find(person => person.host)?.started
          if (started && !me.host) setRoster(previous => previous ?? started)
          if (people.some(person => person.id === me.id)) setStatus('')
        }).subscribe(async state => {
          if (disposed) return
          if (state !== 'SUBSCRIBED') return unavailable()
          try {
            if (await connection.track(latest.current) !== 'ok') unavailable()
            else if (!disposed) setGeneration(n => n + 1)
          } catch { unavailable() }
        })
    }).catch(unavailable)
    return () => {
      disposed = true
      disconnect?.()
    }
  }, [code, me.id, me.host])

  const host = members.find(person => person.host)
  const seats = host ? roomSeats(host, members) : []
  const isHost = host?.id === me.id
  const admitted = seats.some(seat => seat.id === me.id)
  const notice = status || (!host ? 'Chưa thấy chủ phòng. Hãy kiểm tra mã phòng hoặc chờ chủ phòng kết nối lại.'
    : !admitted ? host.started ? 'Phòng đã bắt đầu.' : 'Phòng đã đủ ghế.' : '')

  async function update(change: Partial<Pick<Member, 'bots' | 'started'>>) {
    if (!isHost || !host || host.started || busy || notice || !channel) return
    const next = { ...latest.current, ...change }
    setBusy(true)
    setError('')
    try {
      if (change.started && !saveHost(room, initialSession(change.started, Date.now()))) {
        setError('Không thể lưu ván. Hãy cho phép trình duyệt lưu dữ liệu rồi thử lại.')
        return
      }
      if (await channel.track(next) !== 'ok') throw new Error()
      latest.current = next
      if (next.started) setRoster(next.started)
      if (!saveRoom({ code, me: next })) throw new Error()
    } catch {
      setError('Không thể cập nhật phòng. Vui lòng kiểm tra kết nối.')
    } finally {
      setBusy(false)
    }
  }

  const [note, setNote] = useState('')
  useEffect(() => {
    if (note !== 'Đã chép mã') return
    const timer = setTimeout(() => setNote(''), 2000)
    return () => clearTimeout(timer)
  }, [note])

  async function copy() {
    try {
      // Trang http không bảo mật (ví dụ IP mạng nội bộ) không có navigator.clipboard.
      if (!navigator.clipboard) throw new Error('clipboard')
      await navigator.clipboard.writeText(code)
      setNote('Đã chép mã')
    } catch {
      setNote('Không chép được, hãy đọc mã cho bạn bè.')
    }
  }

  async function share() {
    try {
      await navigator.share({ title: 'Cờ Tỷ Phú Việt Nam', text: inviteText(code) })
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setNote('Không chia sẻ được, hãy sao chép mã.')
    }
  }

  function leave() {
    sessionStorage.removeItem(roomKey)
    onExit()
  }

  if (roster && channel) {
    const paused = !me.host && !hostPresent(roster, members) ? 'Chủ phòng đã rời, ván tạm dừng' : status
    return (
      <>
        {header}
        <OnlineGame room={room} seats={roster} connection={channel} handlers={handlers}
          paused={paused} botSpeed={botSpeed} leave={leave} generation={generation} />
      </>
    )
  }

  const connected = new Set(members.map(member => member.id))
  const canShare = typeof navigator.share === 'function'

  return (
    <HomeFrame toolbar={toolbar}>
      <section className="home-card lobby-card" aria-labelledby="lobby-title">
        <div className="lobby-head">
          <div>
            <h2 id="lobby-title">Phòng chờ</h2>
            <div className="lobby-code" role="img" aria-label={`Mã phòng ${code}`}>
              {[...code].map((char, index) => <span key={index} className="lobby-code-char" aria-hidden="true">{char}</span>)}
            </div>
          </div>
          <div className="lobby-share">
            <div className="lobby-share-buttons">
              <button type="button" className="lobby-button" onClick={copy}><Copy size={18} aria-hidden="true" /> Sao chép mã</button>
              {canShare && <button type="button" className="lobby-button" onClick={share}><Share2 size={18} aria-hidden="true" /> Chia sẻ</button>}
            </div>
            <p className="lobby-note" role="status">{note}</p>
          </div>
        </div>
        {notice ? <p className="lobby-notice" role="status">{notice}</p> : (
          <>
            <p className="lobby-status" role="status">{host?.started ? 'Phòng đã bắt đầu' : 'Đang chờ người chơi'} · {seats.length}/{maxSeats} ghế</p>
            <ol className="lobby-seats" aria-label="Ghế trong phòng">
              {seats.map(seat => {
                const tags = seatTags(seat, { meId: me.id, hostId: host?.id, connected })
                return (
                  <li key={seat.id} className="lobby-seat" style={{ '--token': seat.color } as CSSProperties}>
                    <span className="lobby-avatar" aria-hidden="true"><MascotIcon color={seat.color} /></span>
                    <strong className="lobby-name">{seat.name}</strong>
                    {tags.length > 0 && (
                      <span className="lobby-tags">
                        {tags.map(tag => <span key={tag} className={`lobby-tag${tag === 'Mất kết nối' ? ' is-warning' : ''}`}>{tag}</span>)}
                      </span>
                    )}
                  </li>
                )
              })}
              {!host?.started && Array.from({ length: Math.max(0, maxSeats - seats.length) }, (_, index) => (
                <li key={`empty-${index}`} className="lobby-seat is-empty">Ghế trống</li>
              ))}
            </ol>
            {isHost && host && !host.started ? (
              <div className="lobby-host">
                <div className="lobby-bots" role="group" aria-label="Ghế bot">
                  <span className="lobby-bots-label">Ghế bot</span>
                  <button type="button" aria-label="Bớt ghế bot" disabled={busy || !host.bots}
                    onClick={() => update({ bots: host.bots - 1 })}><Minus size={20} aria-hidden="true" /></button>
                  <span className="lobby-bots-count">{host.bots}</span>
                  <button type="button" aria-label="Thêm ghế bot" disabled={busy || seats.length >= maxSeats}
                    onClick={() => update({ bots: host.bots + 1 })}><Plus size={20} aria-hidden="true" /></button>
                </div>
                <button type="button" className="lobby-start" disabled={busy || seats.length < 2 || seats.length > maxSeats}
                  onClick={() => update({ started: seats })}>Bắt đầu ván</button>
                {seats.length < 2 && <p className="lobby-hint">Cần ít nhất 2 người</p>}
              </div>
            ) : !host?.started && <p className="lobby-wait">Chờ chủ phòng bắt đầu…</p>}
          </>
        )}
        {error && <p className="lobby-error" role="alert">{error}</p>}
        <button type="button" className="lobby-leave" onClick={leave}>Rời phòng</button>
      </section>
    </HomeFrame>
  )
}
