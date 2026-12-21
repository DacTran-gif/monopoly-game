import type { BotSpeed } from '../animation/botSpeed'
import { OnlineGame, type Handlers } from './OnlineGame'
import { hostPresent, initialSession } from './protocol'
import { saveHost } from './hostSave'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { Check } from 'lucide-react'
import { palette } from '../shared/palette'
import { getClient, getClientId } from './client'
import { maxSeats, membersFromPresence, parseRoom, roomCode, roomSeats, validCode, validMember, type Member, type Room, type Seat } from './room'

const roomKey = 'monopoly_online_room_v1'
const lastRoomKey = 'monopoly_last_room_v1'
export type LobbyMode = 'create' | 'join' | Room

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

export function OnlineLobby({ mode, onEnter, onExit }: {
  mode: 'create' | 'join'
  onEnter: (room: Room) => void
  onExit: () => void
}) {
  const [error, setError] = useState('')
  const [color, setColor] = useState(palette[0].value)

  function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name')).trim()
    const host = mode === 'create'
    const code = host ? roomCode() : String(data.get('code')).trim().toUpperCase()
    if (!name) return setError('Vui lòng nhập tên.')
    if (!validCode(code)) return setError('Mã gồm 6 chữ hoặc số, không dùng O, 0, I, 1.')
    let room: Room | null = null
    try {
      room = { code, me: { id: getClientId(), name, color, host, joined: Date.now(), bots: 0, started: null } }
    } catch {
      // getClientId cần localStorage; lỗi được báo ngay dưới đây.
    }
    if (room && saveRoom(room)) onEnter(room)
    else setError('Không lưu được ghế. Hãy cho phép trình duyệt lưu dữ liệu và dùng kết nối an toàn.')
  }

  return (
    <form className="setup-form grid gap-4" onSubmit={enter}>
      <h2>{mode === 'create' ? 'Tạo phòng online' : 'Vào phòng'}</h2>
      {mode === 'join' && <label>Mã phòng
        <input className="room-input uppercase" name="code" maxLength={6} autoComplete="off" required />
      </label>}
      <label>Tên của bạn
        <input className="room-input" name="name" maxLength={24} required />
      </label>
      <fieldset className="color-picker min-w-0">
        <legend>Màu quân của bạn</legend>
        {palette.map(item => (
          <label className="color-option" key={item.value} title={item.name}>
            <input type="radio" name="color" aria-label={item.name} checked={color === item.value}
              onChange={() => setColor(item.value)} />
            <span style={{ backgroundColor: item.value }}>{color === item.value && <Check size={14} aria-hidden="true" />}</span>
          </label>
        ))}
      </fieldset>
      <small>Nếu trùng màu, phòng sẽ chọn màu còn trống cho bạn.</small>
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="button-secondary" onClick={onExit}>Quay lại</button>
        <button className="button-primary grow">{mode === 'create' ? 'Tạo phòng' : 'Vào phòng'}</button>
      </div>
    </form>
  )
}

export function WaitingRoom({ room, onExit, botSpeed }: { room: Room; onExit: () => void; botSpeed: BotSpeed }) {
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

  function leave() {
    sessionStorage.removeItem(roomKey)
    onExit()
  }

  if (roster && channel) {
    const paused = !me.host && !hostPresent(roster, members) ? 'Chủ phòng đã rời, ván tạm dừng' : status
    return <OnlineGame room={room} seats={roster} connection={channel} handlers={handlers}
      paused={paused} botSpeed={botSpeed} leave={leave} generation={generation} />
  }

  return (
    <section className="setup-form mx-auto my-6 grid w-[min(94%,32rem)] gap-3 min-w-0">
      <h2>Phòng <span className="font-mono tracking-widest">{code}</span></h2>
      {notice ? <p role="status">{notice}</p> : (
        <>
          <p role="status">{host?.started ? 'Phòng đã bắt đầu' : 'Đang chờ người chơi'} · {seats.length}/{maxSeats} ghế</p>
          <ol className="grid gap-2">
            {seats.map(seat => (
              <li key={seat.id} className="flex items-center gap-3 rounded-lg border border-stone-200 p-3">
                <span className="size-5 shrink-0 rounded-full" style={{ backgroundColor: seat.color }} />
                <strong className="break-all">{seat.name}{seat.id === me.id && ' (bạn)'}</strong>
                <small className="ml-auto shrink-0">{seat.bot ? 'Bot' : seat.id === host?.id ? 'Chủ phòng'
                  : members.some(m => m.id === seat.id) ? 'Đã vào' : 'Mất kết nối'}</small>
              </li>
            ))}
          </ol>
          {isHost && host && !host.started && (
              <div className="grid grid-cols-2 gap-2">
                <button className="button-secondary" disabled={busy || seats.length >= maxSeats}
                  onClick={() => update({ bots: host.bots + 1 })}>Thêm ghế bot</button>
                <button className="button-secondary" disabled={busy || !host.bots}
                  onClick={() => update({ bots: host.bots - 1 })}>Bớt ghế bot</button>
                <button className="button-primary col-span-2" disabled={busy || seats.length < 2 || seats.length > maxSeats}
                  onClick={() => update({ started: seats })}>Bắt đầu</button>
              </div>
            )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="button-secondary" onClick={leave}>Rời phòng</button>
    </section>
  )
}
