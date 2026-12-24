import { useState, type CSSProperties, type FormEvent } from 'react'
import { characters } from '../shared/characters'
import { MascotIcon } from './MascotIcon'
import { getClientId } from '../online/client'
import { lastRoom, saveRoom } from '../online/OnlineLobby'
import { roomCode, validCode, type Room } from '../online/room'

const saveError = 'Không lưu được ghế. Hãy cho phép trình duyệt lưu dữ liệu và dùng kết nối an toàn.'

export function OnlineEntry({ onEnter }: { onEnter: (room: Room) => void }) {
  const [error, setError] = useState('')
  const [color, setColor] = useState(characters[0].color)
  const [remembered] = useState(lastRoom)

  function enter(form: HTMLFormElement, host: boolean) {
    const data = new FormData(form)
    const name = String(data.get('name') ?? '').trim()
    const code = host ? roomCode() : String(data.get('code') ?? '').trim().toUpperCase()
    if (!name) return setError('Vui lòng nhập tên.')
    if (!validCode(code)) return setError('Mã gồm 6 chữ hoặc số, không dùng O, 0, I, 1.')
    let room: Room | null = null
    try {
      room = { code, me: { id: getClientId(), name, color, host, joined: Date.now(), bots: 0, started: null } }
    } catch {
      // getClientId cần localStorage; lỗi được báo ngay dưới đây.
    }
    if (room && saveRoom(room)) onEnter(room)
    else setError(saveError)
  }

  function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    enter(event.currentTarget, false)
  }

  function rejoin(room: Room) {
    if (saveRoom(room)) onEnter(room)
    else setError(saveError)
  }

  return (
    <form className="online-entry" onSubmit={join} noValidate>
      <div className="online-entry-player">
        <label className="home-field">
          <span>Tên của bạn</span>
          <input className="home-input" name="name" maxLength={24} autoComplete="nickname" placeholder="Nhập tên" />
        </label>
        <fieldset className="token-grid">
          <legend>Chọn nhân vật</legend>
          {characters.map(character => (
            <label className="token-option" key={character.color} style={{ '--token': character.color } as CSSProperties}>
              <input type="radio" name="color" aria-label={character.name} checked={color === character.color}
                onChange={() => setColor(character.color)} />
              <span className="token-art" aria-hidden="true"><MascotIcon color={character.color} /></span>
              <span aria-hidden="true">{character.name}</span>
            </label>
          ))}
        </fieldset>
        <p className="online-entry-hint">Nếu trùng, phòng sẽ chọn nhân vật còn trống cho bạn.</p>
      </div>
      <div className="online-entry-room">
        <label className="home-field">
          <span>Mã phòng</span>
          <input className="home-input uppercase" name="code" maxLength={6} autoComplete="off"
            placeholder="Mã phòng · 6 chữ/số" />
        </label>
        <div className="online-entry-actions">
          <button className="home-button-primary" type="submit">Vào phòng</button>
          <button className="home-button-secondary" type="button"
            onClick={event => event.currentTarget.form && enter(event.currentTarget.form, true)}>Tạo phòng</button>
        </div>
        <p className="online-entry-note">2–6 người, mỗi người dùng thiết bị riêng.</p>
        {remembered && (
          <button className="home-button-secondary online-entry-rejoin" type="button" onClick={() => rejoin(remembered)}>
            Vào lại phòng {remembered.code}
          </button>
        )}
        {error && <p className="online-entry-error" role="alert">{error}</p>}
      </div>
    </form>
  )
}
