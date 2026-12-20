import { expect, it } from 'vitest'
import { getBotAction } from '../botAI'
import { applyAction, initGame } from '../gameEngine'

it('300 ván từ 2 đến 6 bot mới đều kết thúc trong 3.000 thao tác', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const count = 2 + (seed - 1) % 5
    const names = Array.from({ length: count }, (_, i) => `Máy ${i + 1}`)
    let state = initGame(names, seed, names.map(() => 'bot'))
    const context = `Seed ${seed}, ${count} bot`
    for (let step = 0; step < 3000 && state.turnPhase !== 'FINISHED'; step++) {
      const action = getBotAction(state)
      const next = action && applyAction(state, action)
      if (!next || next === state) throw new Error(`${context} bị kẹt ở thao tác ${step}, pha ${state.turnPhase}`)
      state = next
    }
    expect(state.turnPhase, context).toBe('FINISHED')
  }
}, 120_000)
