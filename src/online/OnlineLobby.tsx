import type { BotSpeed } from '../animation/botSpeed'
import { OnlineGame, type Handlers } from './OnlineGame'
import { hostPresent, initialSession } from './protocol'
import { saveHost } from './hostSave'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { getClient, getClientId } from './client'
import { MascotIcon } from '../components/MascotIcon'
import { HomeFrame } from '../components/HomeFrame'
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

  return (
    <HomeFrame toolbar={toolbar}>
    <section className="home-card lobby-card setup-form grid gap-3 min-w-0">
      <h2>Phòng <span className="font-mono tracking-widest">{code}</span></h2>
      {notice ? <p role="status">{notice}</p> : (
        <>
          <p role="status">{host?.started ? 'Phòng đã bắt đầu' : 'Đang chờ người chơi'} · {seats.length}/{maxSeats} ghế</p>
          <ol className="grid gap-2">
            {seats.map(seat => (
              <li key={seat.id} className="flex items-center gap-3 rounded-lg border border-stone-200 p-3">
                <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full border-2 bg-[#fff8e8] p-0.5"
                  style={{ borderColor: seat.color }} aria-hidden="true"><MascotIcon color={seat.color} /></span>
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
    </HomeFrame>
  )
}
