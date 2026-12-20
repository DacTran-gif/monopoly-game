import { getBasicBotAction, getBotAction } from '../src/engine/botAI'
import { applyAction, actingPlayerId, initGame } from '../src/engine/gameEngine'

const games = 1000
// Mỗi cặp ghế và cặp đối diện được thử liên tiếp để cân bằng cả bốn ghế.
const pairs = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]]
let wins = 0
for (let seed = 1; seed <= games; seed++) {
  const seats = pairs[(seed - 1) % pairs.length]
  const names = ['A', 'B', 'C', 'D']
  let state = initGame(names, seed, names.map(() => 'bot'))
  while (state.turnPhase !== 'FINISHED') {
    const strategy = seats.includes(actingPlayerId(state)) ? getBotAction : getBasicBotAction
    const action = strategy(state)
    const next = action && applyAction(state, action)
    if (!next || next === state || state.actionId >= 10000) {
      throw new Error(`Ván bị kẹt ở seed ${seed}, thao tác ${state.actionId}, pha ${state.turnPhase}`)
    }
    state = next
  }
  if (state.winnerId === null) throw new Error(`Không có người thắng ở seed ${seed}`)
  if (seats.includes(state.winnerId)) wins++
}

function report(label: string, count: number) {
  const rate = (count / games).toLocaleString('vi-VN', { style: 'percent', minimumFractionDigits: 1 })
  console.log(`${label} thắng ${count}/${games} ván (${rate})`)
}
report('Bot mới', wins)
report('Bot cũ', games - wins)
