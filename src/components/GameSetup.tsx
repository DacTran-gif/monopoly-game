import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Landmark } from 'lucide-react'
import type { BotSpeed } from '../animation/botSpeed'
import { onlineEnabled } from '../online/client'
import { WaitingRoom, restoreRoom } from '../online/OnlineLobby'
import type { Room } from '../online/room'
import { LocalSetup, type LocalSetupProps } from './LocalSetup'
import { OnlineEntry } from './OnlineEntry'
import './home.css'

type Tab = 'online' | 'local'
const tabs: { id: Tab; label: string }[] = [
  { id: 'online', label: 'Chơi cùng bạn bè' },
  { id: 'local', label: 'Chơi trên máy này' },
]

interface GameSetupProps extends LocalSetupProps {
  botSpeed: BotSpeed
  /** Thanh đầu trang khi đang trong phòng online. */
  header: ReactNode
  /** Nút âm thanh và tốc độ bot ở màn hình chính. */
  toolbar: ReactNode
}

export function GameSetup({ botSpeed, header, toolbar, ...local }: GameSetupProps) {
  const [room, setRoom] = useState<Room | null>(() => onlineEnabled ? restoreRoom() : null)
  const [tab, setTab] = useState<Tab>(onlineEnabled ? 'online' : 'local')
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({})

  if (room) {
    return (
      <>
        {header}
        <WaitingRoom room={room} onExit={() => setRoom(null)} botSpeed={botSpeed} />
      </>
    )
  }

  function moveTab(event: KeyboardEvent<HTMLDivElement>) {
    const keys: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }
    let next: Tab | undefined
    if (event.key in keys) next = tabs[(tabs.findIndex(item => item.id === tab) + keys[event.key] + tabs.length) % tabs.length].id
    else if (event.key === 'Home') next = tabs[0].id
    else if (event.key === 'End') next = tabs[tabs.length - 1].id
    if (!next) return
    event.preventDefault()
    setTab(next)
    tabRefs.current[next]?.focus()
  }

  const localPanel = <LocalSetup {...local} />

  return (
    <main className="home-screen">
      <div className="home-toolbar">{toolbar}</div>
      <div className="home-content">
        <header className="home-brand">
          <span className="home-logo" aria-hidden="true"><Landmark size={34} strokeWidth={1.8} /></span>
          <div>
            <h1>Cờ Tỷ Phú Việt Nam</h1>
            <p>Mua đất, xây nhà, thu tiền thuê khắp dải đất hình chữ S</p>
          </div>
        </header>
        <section className="home-card" aria-label="Bắt đầu chơi">
          {onlineEnabled ? (
            <>
              <div className="home-tabs" role="tablist" aria-label="Cách chơi" onKeyDown={moveTab}>
                {tabs.map(item => (
                  <button key={item.id} ref={element => { tabRefs.current[item.id] = element }} type="button" role="tab"
                    id={`home-tab-${item.id}`} aria-controls={`home-panel-${item.id}`} aria-selected={tab === item.id}
                    tabIndex={tab === item.id ? 0 : -1} className="home-tab" onClick={() => setTab(item.id)}>
                    {item.label}
                  </button>
                ))}
              </div>
              <div role="tabpanel" id="home-panel-online" aria-labelledby="home-tab-online" hidden={tab !== 'online'}>
                <OnlineEntry onEnter={setRoom} />
              </div>
              <div role="tabpanel" id="home-panel-local" aria-labelledby="home-tab-local" hidden={tab !== 'local'}>
                {localPanel}
              </div>
            </>
          ) : localPanel}
        </section>
      </div>
    </main>
  )
}
