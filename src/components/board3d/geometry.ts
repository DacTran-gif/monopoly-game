import type { CSSProperties } from 'react'

export type Face = { style: CSSProperties; text?: string }
export type Part = { style: CSSProperties; faces: Face[] }
type Position = number | string

export const shade = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16)
  const m = (v: number) => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))))
  return (
    '#' +
    [n >> 16, (n >> 8) & 255, n & 255]
      .map(m)
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  )
}
export const q = (v: number) => Math.round(v * 100) / 100
const px = (v: Position) => (typeof v === 'number' ? q(v) + 'px' : v)
const edge = 'inset 0 0 0 0.6px rgba(40,25,10,0.32)'
const base: CSSProperties = { position: 'absolute', boxSizing: 'border-box' }

export function part(x: Position, y: Position, w: number, d: number, z0: number, faces: Face[]): Part {
  return {
    style: {
      position: 'absolute',
      left: px(x),
      top: px(y),
      width: px(w),
      height: px(d),
      transformStyle: 'preserve-3d',
      transform: `translateZ(${px(z0)})`,
      pointerEvents: 'none',
    },
    faces,
  }
}

const winLayers = (wall: string, floor: number, across: number, dirRows: string, dirCols: string) => {
  if (!floor) return ''
  const glass = shade(wall, -0.55),
    frame = shade(wall, -0.08)
  const a = q(floor * 0.3),
    b = q(floor * 0.7),
    cw = q(Math.max(2.4, across)),
    cg = q(Math.max(1.6, across * 0.62))
  return `repeating-linear-gradient(${dirCols}, ${frame} 0 ${q(cw - cg)}px, transparent ${q(cw - cg)}px ${cw}px), repeating-linear-gradient(${dirRows}, transparent 0 ${a}px, ${glass} ${a}px ${b}px, transparent ${b}px ${q(floor)}px), `
}
export const box = (
  x: number,
  y: number,
  w: number,
  d: number,
  h: number,
  z0: number,
  wall: string,
  top: string,
  floor: number = 0,
  radius?: string,
): Part => {
  const faces: Face[] = [
    {
      style: {
        ...base,
        ...(radius && { borderRadius: radius }),
        ...(h > 0 && { boxShadow: edge }),
        left: '0',
        top: '0',
        width: `${q(w)}px`,
        height: `${q(d)}px`,
        transform: `translateZ(${q(h)}px)`,
        background: `linear-gradient(135deg, ${shade(top, 0.14)}, ${top} 60%, ${shade(top, -0.08)})`,
      },
    },
  ]
  if (h > 0) {
    const ac = floor ? floor * 0.55 : 0
    const vg = (c: string, dir: string) =>
      `linear-gradient(${dir}, ${shade(c, -0.22)}, ${c} 35%, ${shade(c, 0.05)})`
    faces.push(
      {
        style: {
          ...base,
          boxShadow: edge,
          left: '0',
          top: '0',
          width: `${q(w)}px`,
          height: `${q(h)}px`,
          transformOrigin: '50% 0',
          transform: 'rotateX(90deg)',
          background: `${winLayers(shade(wall, -0.3), floor, ac, 'to bottom', 'to right')}${vg(shade(wall, -0.3), 'to bottom')}`,
        },
      },
      {
        style: {
          ...base,
          boxShadow: edge,
          left: '0',
          top: `${q(d)}px`,
          width: `${q(w)}px`,
          height: `${q(h)}px`,
          transformOrigin: '50% 0',
          transform: 'rotateX(90deg)',
          background: `${winLayers(shade(wall, 0.06), floor, ac, 'to bottom', 'to right')}${vg(shade(wall, 0.06), 'to bottom')}`,
        },
      },
      {
        style: {
          ...base,
          boxShadow: edge,
          left: '0',
          top: '0',
          width: `${q(h)}px`,
          height: `${q(d)}px`,
          transformOrigin: '0 50%',
          transform: 'rotateY(-90deg)',
          background: `${winLayers(shade(wall, -0.42), floor, ac, 'to right', 'to bottom')}${vg(shade(wall, -0.42), 'to right')}`,
        },
      },
      {
        style: {
          ...base,
          boxShadow: edge,
          left: `${q(w)}px`,
          top: '0',
          width: `${q(h)}px`,
          height: `${q(d)}px`,
          transformOrigin: '0 50%',
          transform: 'rotateY(-90deg)',
          background: `${winLayers(shade(wall, -0.12), floor, ac, 'to right', 'to bottom')}${vg(shade(wall, -0.12), 'to right')}`,
        },
      },
    )
  }
  return part(x, y, w, d, z0, faces)
}
export const flat = (
  x: Position,
  y: Position,
  w: number,
  d: number,
  z0: number,
  bg: string,
  radius?: string,
): Part =>
  part(x, y, w, d, z0, [
    {
      style: {
        ...base,
        ...(radius && { borderRadius: radius }),
        left: '0',
        top: '0',
        width: `${q(w)}px`,
        height: `${q(d)}px`,
        background: bg,
      },
    },
  ])
export const contact = (x: number, y: number, w: number, d: number): Part =>
  flat(
    x - w * 0.14,
    y - d * 0.1,
    w * 1.28,
    d * 1.3,
    0.3,
    'radial-gradient(closest-side, rgba(40,25,10,0.34), rgba(40,25,10,0.12) 60%, transparent)',
    '50%',
  )
export const front = (x: number, y: number, w: number, h: number, z0: number, bg: string): Part =>
  part(x, y, w, 0.01, z0, [
    {
      style: {
        ...base,
        left: '0',
        top: '0',
        width: `${q(w)}px`,
        height: `${q(h)}px`,
        transformOrigin: '50% 0',
        transform: 'rotateX(90deg)',
        borderRadius: '1px',
        background: bg,
        boxShadow: 'inset 0 0 0 0.6px rgba(0,0,0,0.35)',
      },
    },
  ])
export const gable = (
  x: number,
  y: number,
  w: number,
  d: number,
  z0: number,
  rh: number,
  roof: string,
  gw: string,
  o: number,
  ends?: string,
): Part[] => {
  const e = o * 0.35,
    Rn = d / 2 + o,
    run1 = Rn * 0.42,
    run2 = Rn - run1,
    T = rh + e,
    rise1 = T * 0.26,
    rise2 = T - rise1
  const L1 = Math.hypot(run1, rise1),
    L2 = Math.hypot(run2, rise2)
  const a1 = (Math.atan2(rise1, run1) * 180) / Math.PI,
    a2 = (Math.atan2(rise2, run2) * 180) / Math.PI
  const W = w + 2 * o,
    t = q(Math.max(1.4, W / 18))
  const tiles = (base: string) =>
    `repeating-linear-gradient(to right, rgba(30,15,5,0.22) 0 0.6px, transparent 0.6px ${t}px), linear-gradient(to bottom, ${shade(base, 0.08)}, ${base} 55%, ${shade(base, -0.12)})`
  const nb = shade(roof, -0.24),
    sb = shade(roof, 0.02),
    trim = shade(roof, -0.45)
  const zw = -e + rise1 * Math.min(1, o / (run1 || 1)),
    ym = run1 - o
  const gz = Math.max(0.01, rh)
  const pct = (zz: number, yy: number) => `${q((Math.max(0, zz) / gz) * 100)}% ${q((yy / (d || 1)) * 100)}%`
  const clip = `polygon(0 0, ${pct(zw, 0)}, ${pct(-e + rise1, Math.max(0, ym))}, ${pct(rh, d / 2)}, ${pct(-e + rise1, d - Math.max(0, ym))}, ${pct(zw, d)}, 0 100%)`
  const faces: Face[] = [
    {
      style: {
        ...base,
        left: '0',
        top: `${q(-o)}px`,
        width: `${q(W)}px`,
        height: `${q(L1)}px`,
        transformOrigin: '50% 0',
        transform: `translateZ(${q(-e)}px) rotateX(${q(a1)}deg)`,
        background: tiles(nb),
        borderTop: `1px solid ${trim}`,
      },
    },
    {
      style: {
        ...base,
        left: '0',
        top: `${q(-o + run1)}px`,
        width: `${q(W)}px`,
        height: `${q(L2 + 0.4)}px`,
        transformOrigin: '50% 0',
        transform: `translateZ(${q(-e + rise1)}px) rotateX(${q(a2)}deg)`,
        background: tiles(nb),
      },
    },
    {
      style: {
        ...base,
        left: '0',
        top: `${q(d + o - L1)}px`,
        width: `${q(W)}px`,
        height: `${q(L1)}px`,
        transformOrigin: '50% 100%',
        transform: `translateZ(${q(-e)}px) rotateX(${q(-a1)}deg)`,
        background: tiles(sb),
        borderBottom: `1px solid ${trim}`,
      },
    },
    {
      style: {
        ...base,
        left: '0',
        top: `${q(d + o - run1 - L2 - 0.4)}px`,
        width: `${q(W)}px`,
        height: `${q(L2 + 0.4)}px`,
        transformOrigin: '50% 100%',
        transform: `translateZ(${q(-e + rise1)}px) rotateX(${q(-a2)}deg)`,
        background: tiles(sb),
      },
    },
    {
      style: {
        ...base,
        left: `${q(o)}px`,
        top: '0',
        width: `${q(gz)}px`,
        height: `${q(d)}px`,
        transformOrigin: '0 50%',
        transform: 'rotateY(-90deg)',
        clipPath: clip,
        background: shade(gw, -0.42),
      },
    },
    {
      style: {
        ...base,
        left: `${q(o + w)}px`,
        top: '0',
        width: `${q(gz)}px`,
        height: `${q(d)}px`,
        transformOrigin: '0 50%',
        transform: 'rotateY(-90deg)',
        clipPath: clip,
        background: shade(gw, -0.14),
      },
    },
  ]
  const out = [part(x - o, y, W, d, z0, faces)]
  const rc = Math.max(1.2, d * 0.07)
  out.push(
    box(
      x - o * 0.7,
      y + d / 2 - rc / 2,
      w + o * 1.4,
      rc,
      rc,
      z0 + rh - rc * 0.45,
      trim,
      shade(roof, -0.3),
      0,
    ),
  )
  if (ends) {
    const s = rc * 1.5
    out.push(
      box(x - o * 0.85, y + d / 2 - s / 2, s, s, s * 1.5, z0 + rh - rc * 0.2, ends, shade(ends, 0.2), 0),
    )
    out.push(
      box(
        x + w + o * 0.85 - s,
        y + d / 2 - s / 2,
        s,
        s,
        s * 1.5,
        z0 + rh - rc * 0.2,
        ends,
        shade(ends, 0.2),
        0,
      ),
    )
  }
  return out
}
export const sign = (
  x: number,
  y: number,
  w: number,
  h: number,
  z0: number,
  bg: string,
  text: string,
  fs: number,
  color: string,
): Part =>
  part(x, y, w, 0.01, z0, [
    {
      style: {
        ...base,
        left: '0',
        top: `${q(-h)}px`,
        width: `${q(w)}px`,
        height: `${q(h)}px`,
        transformOrigin: '50% 100%',
        transform: 'rotateX(-90deg)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        whiteSpace: 'nowrap',
        borderRadius: '2px',
        background: bg,
        boxShadow: 'inset 0 0 0 0.8px rgba(0,0,0,0.3)',
        font: `800 ${q(fs)}px 'Be Vietnam Pro', sans-serif`,
        letterSpacing: '0.04em',
        color,
      },
      text,
    },
  ])

export function sprite(
  xc: Position,
  yc: Position,
  w: number,
  h: number,
  z0: number,
  extraRot: number,
  layers: Face[],
): Part {
  return {
    style: {
      position: 'absolute',
      left: px(xc),
      top: px(yc),
      width: px(w),
      height: px(h),
      transformOrigin: '50% 100%',
      pointerEvents: 'none',
      transform: `translate(-50%,-100%) translateZ(${px(z0)}) rotateZ(calc(-1deg * (var(--spin) + ${extraRot}))) rotateX(calc(-1deg * var(--tilt)))`,
    },
    faces: layers.map(({ style, ...rest }) => ({ ...rest, style: { ...base, ...style } })),
  }
}
