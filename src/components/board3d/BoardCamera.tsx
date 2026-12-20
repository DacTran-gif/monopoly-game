import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { Crosshair, RotateCcw, RotateCw } from 'lucide-react'
import { dragView, initialView, turn, type View } from './rotation'

type Drag = { id: number; x: number; y: number; start: View; current: View; moved: boolean }

// Thu nhỏ khi xoay chéo để các góc bàn vẫn nằm trong khung.
function zoom({ spin, tilt }: View) {
  const radians = (spin * Math.PI) / 180
  const diagonal = Math.abs(Math.cos(radians)) + Math.abs(Math.sin(radians))
  return Math.min(1, 1.05 / diagonal, 0.94 / (diagonal * Math.cos((tilt * Math.PI) / 180) + 0.1))
}

export function BoardCamera({ size, children }: { size: number; children: ReactNode }) {
  const [view, setView] = useState(initialView)
  const stage = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const suppressClick = useRef(false)

  function start(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || drag.current) return
    suppressClick.current = false
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      start: view,
      current: view,
      moved: false,
    }
    // Giữ đích bấm ban đầu cho thao tác chạm không kéo.
    const target = (event.target as Element).closest('button') ?? event.currentTarget
    target.setPointerCapture(event.pointerId)
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    const element = stage.current
    if (!d || !element || event.pointerId !== d.id) return
    const dx = event.clientX - d.x,
      dy = event.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 4) return
    d.moved = true
    d.current = dragView(d.start, dx, dy)
    element.dataset.dragging = 'true'
    element.style.setProperty('--spin', String(d.current.spin))
    element.style.setProperty('--tilt', String(d.current.tilt))
    element.style.setProperty('--zoom', String(zoom(d.current)))
  }
  function finish(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || event.pointerId !== d.id) return
    drag.current = null
    suppressClick.current = d.moved
    if (d.moved) {
      delete event.currentTarget.dataset.dragging
      setView(d.current)
    }
  }
  return (
    <>
      <div
        ref={stage}
        className="b3-stage"
        style={
          {
            '--s': size + 'px',
            perspective: size * 3.2,
            '--spin': view.spin,
            '--tilt': view.tilt,
            '--zoom': zoom(view),
          } as CSSProperties
        }
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
        onClickCapture={(event) => {
          if (suppressClick.current && event.detail > 0) event.stopPropagation()
        }}
      >
        <div className="b3-board">{children}</div>
      </div>
      <div className="b3-controls" role="group" aria-label="Góc nhìn bàn cờ">
        <button type="button" aria-label="Xoay trái" onClick={() => setView((v) => turn(v, -1))}>
          <RotateCcw aria-hidden="true" />
          <span>Xoay trái</span>
        </button>
        <button type="button" aria-label="Xoay phải" onClick={() => setView((v) => turn(v, 1))}>
          <RotateCw aria-hidden="true" />
          <span>Xoay phải</span>
        </button>
        <button type="button" aria-label="Đặt lại" onClick={() => setView(initialView)}>
          <Crosshair aria-hidden="true" />
          <span>Đặt lại</span>
        </button>
      </div>
    </>
  )
}
