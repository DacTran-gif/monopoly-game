export const initialView = { spin: 0, tilt: 42 }
export type View = typeof initialView

export function turn(view: View, direction: -1 | 1): View {
  return { ...view, spin: view.spin + direction * 90 }
}

export function dragView(view: View, dx: number, dy: number): View {
  return {
    spin: view.spin - dx * 0.45,
    tilt: Math.max(22, Math.min(68, view.tilt - dy * 0.2)),
  }
}
