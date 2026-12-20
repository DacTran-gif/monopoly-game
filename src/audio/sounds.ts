import type { GameEffect } from '../engine/types'

let context: AudioContext | undefined
let output: GainNode | undefined

// Chỉ gọi từ thao tác bấm của người chơi.
export function enableAudio() {
  if (!window.AudioContext) return
  try {
    context ??= new AudioContext()
    if (!output) {
      output = context.createGain()
      output.connect(context.destination)
    }
    output.gain.value = 1
    if (context.state === 'suspended') void context.resume().catch(() => {})
  } catch {
    // Trình duyệt có thể chặn âm thanh ngay cả khi đã tương tác.
  }
}

export function muteAudio() {
  if (output) output.gain.value = 0
}

function tone(type: OscillatorType, from: number, to: number, duration: number, delay = 0) {
  if (!context || !output || !output.gain.value || context.state !== 'running') return
  const start = context.currentTime + delay
  const end = start + duration
  const oscillator = context.createOscillator()
  const volume = context.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(from, start)
  oscillator.frequency.exponentialRampToValueAtTime(to, end)
  volume.gain.setValueAtTime(0, start)
  volume.gain.linearRampToValueAtTime(0.045, start + 0.004)
  volume.gain.exponentialRampToValueAtTime(0.0001, end)
  oscillator.connect(volume).connect(output)
  oscillator.onended = () => {
    oscillator.disconnect()
    volume.disconnect()
  }
  oscillator.start(start)
  oscillator.stop(end)
}

export function playDice() {
  for (const [i, frequency] of [820, 580, 940, 650, 740].entries()) {
    tone('triangle', frequency, 160, 0.045, i * 0.05)
  }
}

export function playStep() {
  tone('sine', 380, 135, 0.075)
}

export function playCash() {
  tone('sine', 880, 880, 0.13)
  tone('sine', 1320, 1320, 0.17, 0.09)
}

export function playCard() {
  tone('triangle', 310, 1050, 0.18)
}

export function playJail() {
  tone('triangle', 240, 90, 0.27)
}

export function playEffectSound(effect: GameEffect) {
  switch (effect.type) {
    case 'dice': return playDice()
    case 'move': return playStep()
    case 'cash': if (effect.amount > 0) playCash()
      break
    case 'card': return playCard()
    case 'teleport': return playJail()
  }
}
