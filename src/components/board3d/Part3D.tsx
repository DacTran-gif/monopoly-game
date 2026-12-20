import { memo } from 'react'
import type { Part } from './geometry'

export const Part3D = memo(function Part3D({ part }: { part: Part }) {
  return (
    <div style={part.style}>
      {part.faces.map(({ style, text }, index) => (
        <div key={index} style={style}>
          {text}
        </div>
      ))}
    </div>
  )
})
