import { useState, type FormEvent } from 'react'
import { ArrowRight, Bot, Building2, Check, Play, UserRound } from 'lucide-react'
import type { PlayerKind } from '../engine/types'
import { DiceFace } from './DiceFace'
import './setup-options.css'

const playerCounts = [2, 3, 4, 5, 6]
const palette = [
  { name: 'Đỏ son', value: '#aa3545' },
  { name: 'Xanh lam', value: '#2a5eb2' },
  { name: 'Vàng hổ phách', value: '#a9550e' },
  { name: 'Xanh lục', value: '#267143' },
  { name: 'Tím', value: '#7d499e' },
  { name: 'Xanh ngọc', value: '#166c71' },
  { name: 'Hồng', value: '#aa3f77' },
  { name: 'Xám than', value: '#485766' },
]

export interface PlayerSetup {
  name: string
  color: string
  kind: PlayerKind
}

const initialPlayers: PlayerSetup[] = palette.slice(0, playerCounts.at(-1)).map(({ value }) => ({
  name: '', color: value, kind: 'human',
}))

const playerKinds = [
  { kind: 'human', label: 'Người', Icon: UserRound },
  { kind: 'bot', label: 'Bot', Icon: Bot },
] as const

function defaultName(kind: PlayerKind, index: number) {
  return `${kind === 'bot' ? 'Bot' : 'Người chơi'} ${index + 1}`
}

function SetupIllustration() {
  return (
    <div className="setup-art" aria-hidden="true">
      <div className="art-circle" />
      <div className="art-board">
        <div className="art-board-field">
          <Building2 size={54} strokeWidth={1.4} />
        </div>
      </div>
      <div className="art-deed art-deed-back">
        <span />
        <span />
        <span />
      </div>
      <div className="art-deed">
        <Building2 size={26} strokeWidth={1.6} />
        <span />
        <span />
        <span />
      </div>
      <div className="art-dice">
        <DiceFace value={4} />
        <DiceFace value={5} />
      </div>
    </div>
  )
}

interface GameSetupProps {
  onStart: (players: PlayerSetup[]) => void
  onResume?: () => void
  savedGameSummary?: string
}

export function GameSetup({ onStart, onResume, savedGameSummary }: GameSetupProps) {
  const [count, setCount] = useState(2)
  const [players, setPlayers] = useState(initialPlayers)
  const activePlayers = players.slice(0, count)

  function rename(index: number, name: string) {
    setPlayers(previous => previous.map((player, playerIndex) => (
      playerIndex === index ? { ...player, name } : player
    )))
  }

  function changeKind(index: number, kind: PlayerKind) {
    setPlayers(previous => previous.map((player, playerIndex) => (
      playerIndex === index ? { ...player, kind } : player
    )))
  }

  function changeColor(index: number, color: string) {
    setPlayers(previous => previous.map((player, playerIndex) => {
      if (playerIndex === index) return { ...player, color }
      if (player.color === color) return { ...player, color: previous[index].color }
      return player
    }))
  }

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onStart(activePlayers.map((player, index) => ({
      ...player, name: player.name.trim() || defaultName(player.kind, index),
    })))
  }

  return (
    <main className="setup-layout">
      <section className="setup-intro" aria-labelledby="setup-title">
        <h1 id="setup-title">Cờ Tỷ Phú<br />{' '}<em>Việt Nam</em></h1>
        <p>Mua đất, xây nhà và thu tiền thuê qua 40 ô bàn cờ mang tên các địa danh Việt Nam.</p>
        <SetupIllustration />
      </section>

      <form className="setup-form" onSubmit={start}>
        <h2>Thiết lập ván chơi</h2>
        {onResume && (
          <section className="resume-game" aria-labelledby="resume-title">
            <div>
              <h3 id="resume-title">Ván đã lưu</h3>
              {savedGameSummary && <p>{savedGameSummary}</p>}
            </div>
            <button className="button-primary resume-button" type="button" onClick={onResume}>
              <Play size={16} aria-hidden="true" /> Chơi tiếp
            </button>
          </section>
        )}
        <fieldset className="count-picker">
          <legend>Số người chơi</legend>
          <div className="count-options">
            {playerCounts.map(option => (
              <label key={option} className="count-option">
                <input type="radio" name="player-count" value={option} checked={count === option}
                  onChange={() => setCount(option)} />
                <span>{option} người</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="setup-players">
          {activePlayers.map((player, index) => (
            <div className="setup-player" key={index}>
              <label className="setup-player-name" htmlFor={`player-name-${index}`}>
                Tên người chơi {index + 1}
              </label>
              <input id={`player-name-${index}`} type="text" autoComplete="off" maxLength={24}
                value={player.name} placeholder={defaultName(player.kind, index)}
                onChange={event => rename(index, event.target.value)} />
              <fieldset className="setup-player-kind">
                <legend className="sr-only">Loại người chơi {index + 1}</legend>
                {playerKinds.map(({ kind, label, Icon }) => (
                  <label className="kind-option" key={kind}>
                    <input type="radio" name={`player-kind-${index}`} value={kind}
                      checked={player.kind === kind} onChange={() => changeKind(index, kind)} />
                    <span><Icon size={15} aria-hidden="true" /> {label}</span>
                  </label>
                ))}
              </fieldset>
              <fieldset className="color-picker">
                <legend className="sr-only">Màu quân của người chơi {index + 1}</legend>
                {palette.map(({ name, value }) => (
                  <label className="color-option" key={value} title={name}>
                    <input type="radio" name={`color-${index}`} aria-label={name} checked={player.color === value}
                      onChange={() => changeColor(index, value)} />
                    <span style={{ backgroundColor: value }}>
                      {player.color === value && <Check size={14} strokeWidth={3} aria-hidden="true" />}
                    </span>
                  </label>
                ))}
              </fieldset>
            </div>
          ))}
        </div>

        <button className="button-primary setup-start" type="submit">
          Bắt đầu ván chơi <ArrowRight size={19} aria-hidden="true" />
        </button>
      </form>
    </main>
  )
}
