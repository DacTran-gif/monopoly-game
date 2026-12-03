const pipPositions = [
  [],
  [4],
  [0, 8],
  [0, 4, 8],
  [0, 2, 6, 8],
  [0, 2, 4, 6, 8],
  [0, 2, 3, 5, 6, 8],
]

export function DiceFace({ value }: { value?: number }) {
  const pips = pipPositions[value ?? 0]
  return (
    <span className="die" role="img" aria-label={value ? `Xúc xắc ${value}` : 'Xúc xắc chưa tung'}>
      {Array.from({ length: 9 }, (_, index) => (
        <span key={index} className={pips.includes(index) ? 'die-pip visible-pip' : 'die-pip'} />
      ))}
      {value === undefined && <span className="die-placeholder" aria-hidden="true">?</span>}
    </span>
  )
}
