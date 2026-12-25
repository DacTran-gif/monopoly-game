import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { actionScale, botDelays, type BotSpeed } from '../animation/botSpeed'
import { useEffectPlayer } from '../animation/useEffectPlayer'
import { playEffectSound } from '../audio/sounds'
import { GameBoard } from '../components/GameBoard'
import { PlayerPanel } from '../components/PlayerPanel'
import { GameResults } from '../components/GameResults'
import { chooseBotAction } from '../engine/botAI'
import { actingPlayerId } from '../engine/gameEngine'
import type { GameAction } from '../engine/types'
import type { Session } from '../savedGame'
import { loadHost, saveHost } from './hostSave'
import {
  canAct, guestAction, guestState, hostAction, hostBotAction, stateMessage,
  type ActionMessage, type StateMessage,
} from './protocol'
import type { Room, Seat } from './room'

export interface Handlers {
  action: (message: ActionMessage) => void
  state: (message: StateMessage) => void
  sync: () => void
}

interface Props {
  generation: number
  room: Room
  seats: Seat[]
  connection: RealtimeChannel
  handlers: RefObject<Handlers | null>
  paused: string
  botSpeed: BotSpeed
  leave: () => void
}

export function OnlineGame({ generation, room, seats, connection, handlers, paused, botSpeed, leave }: Props) {
  const id = room.me.id
  const isHost = room.me.host && seats[0].id === id
  const [session, setSession] = useState<Session | null>(() => isHost ? loadHost(room) : null)
  const current = useRef(session)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [scale, setScale] = useState(1)
  const [resultsDismissed, setResultsDismissed] = useState(false)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const { playing, positions, cash, currentEffect, changes } = useEffectPlayer(session?.game ?? null, playEffectSound, scale, 360)

  function send(event: 'state' | 'action' | 'sync', payload: object) {
    void connection.send({ type: 'broadcast', event, payload }).then(result => {
      if (result !== 'ok') setError('Gửi dữ liệu thất bại. Hãy kiểm tra kết nối.')
    }).catch(() => setError('Không gửi được dữ liệu phòng.'))
  }

  function publish() {
    if (isHost && current.current && !paused) send('state', stateMessage(current.current, id))
  }

  function display(next: Session) {
    const before = current.current?.game
    setScale(actionScale(botSpeed, !!before && before.players[actingPlayerId(before)].kind === 'bot'))
    current.current = next
    setSession(next)
  }

  function commit(next: Session) {
    if (!isHost || paused || next === current.current) return
    display(next)
    if (!saveHost(room, next)) setError('Không thể lưu ván trên máy chủ phòng.')
    publish()
  }

  useLayoutEffect(() => {
    handlers.current = {
      sync: publish,
      action(message) {
        if (!isHost || paused || !current.current || message?.clientId === id) return
        commit(hostAction(current.current, seats, message))
      },
      state(message) {
        if (isHost || paused) return
        const next = guestState(current.current, seats, message)
        if (next && next !== current.current) {
          setPending(false)
          setError('')
          display(next)
        }
      },
    }
    return () => { handlers.current = null }
  })

  useEffect(() => {
    if (paused) return
    if (isHost) {
      handlers.current?.sync()
      return
    }
    const request = () => send('sync', { clientId: id })
    request()
    window.addEventListener('online', request)
    return () => window.removeEventListener('online', request)
  }, [paused, isHost, connection, handlers, id, generation])

  useEffect(() => {
    if (isHost || paused || (session && !pending)) return
    const timer = window.setInterval(() => {
      send('sync', { clientId: id })
      if (pending) setPending(false)
    }, 4000)
    return () => window.clearInterval(timer)
  }, [isHost, paused, session, pending, connection, id])

  useEffect(() => {
    if (!isHost || paused || playing || !session) return
    const action = chooseBotAction(session.game)
    if (!action) return
    const timer = window.setTimeout(() => {
      if (current.current === session) commit(hostBotAction(session, seats, action))
    }, botDelays[botSpeed])
    return () => window.clearTimeout(timer)
  }, [session, playing, paused, botSpeed, isHost, seats])

  const locked = !session || !!paused || pending || playing || !canAct(session, seats, id)
  function play(action: GameAction) {
    if (locked || !session || current.current !== session) return
    const message = guestAction(session, seats, id, action)
    if (!message) return
    if (isHost) commit(hostAction(session, seats, message))
    else {
      setPending(true)
      send('action', message)
    }
  }

  const mine = seats.find(seat => seat.id === id)
  const finished = !!session && session.game.winnerId !== null && !playing
  return (
    <>
      <section className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 pt-2 text-sm">
        <strong>Phòng {room.code} · {mine?.name ?? 'Đang xem'}{isHost && ' · Chủ phòng'}</strong>
        {confirmLeave && !finished ? (
          <span className="online-leave-confirm" role="group" aria-label="Xác nhận rời phòng">
            <span>{isHost ? 'Ván sẽ tạm dừng với mọi người cho tới khi bạn vào lại.' : 'Bạn có thể vào lại bằng mã phòng.'}</span>
            <button type="button" className="button-secondary" onClick={() => setConfirmLeave(false)}>Ở lại</button>
            <button type="button" className="button-danger" onClick={leave}>Rời phòng</button>
          </span>
        ) : (
          <button type="button" className="button-secondary" onClick={() => finished ? leave() : setConfirmLeave(true)}>Rời phòng</button>
        )}
        {(paused || error || !session) && (
          <p className="w-full font-semibold text-red-800" role="status">
            {paused || error || (isHost ? 'Không thể khôi phục ván đã lưu.' : 'Đang đồng bộ ván…')}
          </p>
        )}
      </section>
      {session && (
        <main className="game-layout" style={{ '--action-scale': scale } as CSSProperties}>
          <GameBoard game={session.game} tokenColors={session.tokenColors} positions={positions}
            playing={playing} locked={locked} onAction={play} currentEffect={currentEffect} />
          <PlayerPanel game={session.game} tokenColors={session.tokenColors} cash={cash} changes={changes}
            hasHistory={false} playing={locked} animating={playing} onAction={play} onlineClientCanAct={!locked}
            onShowResults={finished ? () => setResultsDismissed(false) : undefined} />
          {finished && !resultsDismissed && (
            <GameResults game={session.game} tokenColors={session.tokenColors} onClose={() => setResultsDismissed(true)} />
          )}
        </main>
      )}
    </>
  )
}
