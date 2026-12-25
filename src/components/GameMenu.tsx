import { useEffect, useRef, useState } from 'react'
import { BookOpen, Flag, House, Menu, Play } from 'lucide-react'
import { RulesDialog } from './RulesDialog'
import './dialogs.css'

export type BoardBackground = 'clouds' | 'landscape'

export const boardBackgrounds: { id: BoardBackground; label: string }[] = [
  { id: 'clouds', label: 'Mây giấy' },
  { id: 'landscape', label: 'Phong cảnh' },
]

interface Props {
  onClose: () => void
  onHome: () => void
  /** Bỏ trống khi ván đã kết thúc. */
  onEndEarly?: () => void
  background: BoardBackground
  onBackgroundChange: (background: BoardBackground) => void
}

/** Menu trong ván trên máy này. Ván tạm dừng khi menu đang mở. */
export function GameMenu({ onClose, onHome, onEndEarly, background, onBackgroundChange }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [confirming, setConfirming] = useState(false)
  const [rules, setRules] = useState(false)
  useEffect(() => {
    const element = dialog.current
    if (element && !element.open) element.showModal()
  }, [])
  const close = () => dialog.current?.close()

  return (
    <dialog ref={dialog} className="game-dialog menu-dialog" aria-labelledby="menu-title" onClose={onClose}>
      <header className="game-dialog-head">
        <span className="game-dialog-icon" aria-hidden="true"><Menu size={22} /></span>
        <div>
          <h2 id="menu-title">Menu</h2>
          <p className="game-dialog-sub">{onEndEarly ? 'Ván đang tạm dừng.' : 'Ván đã kết thúc.'}</p>
        </div>
      </header>
      {confirming && onEndEarly ? (
        <div className="menu-confirm" role="group" aria-labelledby="confirm-title">
          <h3 id="confirm-title">Kết thúc ván ngay?</h3>
          <p>Người có tổng tài sản cao nhất sẽ thắng. Không thể hoàn tác.</p>
          <div className="menu-confirm-actions">
            <button type="button" className="button-secondary" onClick={() => setConfirming(false)}>Quay lại</button>
            <button type="button" className="button-danger" onClick={() => { onEndEarly(); close() }}>Kết thúc ván</button>
          </div>
        </div>
      ) : (
        <div className="menu-list">
          <button type="button" className="button-primary menu-item" onClick={close}>
            <Play size={18} aria-hidden="true" /> {onEndEarly ? 'Tiếp tục chơi' : 'Đóng menu'}
          </button>
          <button type="button" className="button-secondary menu-item" onClick={() => setRules(true)}>
            <BookOpen size={18} aria-hidden="true" /> Luật chơi
          </button>
          <fieldset className="menu-backgrounds">
            <legend>Nền bàn cờ</legend>
            {boardBackgrounds.map(item => (
              <label key={item.id} className="menu-background">
                <input type="radio" name="board-background" checked={background === item.id}
                  onChange={() => onBackgroundChange(item.id)} />
                <span className={`menu-swatch is-${item.id}`} aria-hidden="true" />
                {item.label}
              </label>
            ))}
          </fieldset>
          {onEndEarly && (
            <button type="button" className="button-secondary menu-item" onClick={() => setConfirming(true)}>
              <Flag size={18} aria-hidden="true" /> Kết thúc ván sớm
            </button>
          )}
          <button type="button" className="button-secondary menu-item" onClick={() => { close(); onHome() }}>
            <House size={18} aria-hidden="true" /> Về màn hình chính
          </button>
        </div>
      )}
      {rules && <RulesDialog onClose={() => setRules(false)} />}
    </dialog>
  )
}
