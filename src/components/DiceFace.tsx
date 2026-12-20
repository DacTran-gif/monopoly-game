import { useEffect, useState } from 'react'

const pipPositions = [
  [],
  [4],
  [0, 8],
  [0, 4, 8],
  [0, 2, 6, 8],
  [0, 2, 4, 6, 8],
  [0, 2, 3, 5, 6, 8],
]

export function DiceFace({ value, rolling = false }: { value?: number; rolling?: boolean }) {
  const [face, setFace] = useState(1)

  useEffect(() => {
    if (!rolling) return
    function shuffle() {
      const offset = 1 + Math.floor(Math.random() * 5)
      setFace(previous => (previous - 1 + offset) % 6 + 1)
    }
    shuffle()
    const timer = window.setInterval(shuffle, 80)
    return () => window.clearInterval(timer)
  }, [rolling])

  const pips = pipPositions[rolling ? face : value ?? 0]
  return (
    <span className="die" data-rolling={rolling || undefined} role="img" aria-label={value ? `Xúc xắc ${value}` : 'Xúc xắc chưa tung'}>
      {Array.from({ length: 9 }, (_, index) => (
        <span key={index} className={pips.includes(index) ? 'die-pip visible-pip' : 'die-pip'} />
      ))}
      {!rolling && value === undefined && <span className="die-placeholder" aria-hidden="true">?</span>}
    </span>
  )
}
