import { defaultBotConfig, getBasicBotAction, getBotAction, type BotConfig } from '../src/engine/botAI'
import { applyAction, actingPlayerId, initGame } from '../src/engine/gameEngine'

// Chạy riêng cấu hình mặc định bằng npm run sim -- --default.
declare const process: { argv: string[] }
const duel = process.argv.includes('--default')
const games = duel ? 5000 : 3000
const pairs = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]]
const off: BotConfig = { buyToCompleteSet: false, unmortgage: false, payJailEarly: false, buildByRentGain: false }
const variants = duel ? [{ label: 'Bot mới', config: defaultBotConfig }] : [
  { label: 'Bot cũ (đối chứng)', config: null },
  ...Object.keys(off).map(label => ({ label, config: { ...off, [label]: true } })),
  { label: 'Bật cả bốn', config: { ...defaultBotConfig, payJailEarly: true } },
]

function simulate(config: Readonly<BotConfig> | null) {
  let wins = 0
  for (let seed = 1; seed <= games; seed++) {
    const seats = pairs[(seed - 1) % pairs.length]
    let state = initGame(['A', 'B', 'C', 'D'], seed, ['bot', 'bot', 'bot', 'bot'])
    while (state.turnPhase !== 'FINISHED') {
      const action = config && seats.includes(actingPlayerId(state))
        ? getBotAction(state, config) : getBasicBotAction(state)
      const next = action && applyAction(state, action)
      if (!next || next === state || state.actionId >= 10000) {
        throw new Error(`Kẹt ở seed ${seed}, pha ${state.turnPhase}`)
      }
      state = next
    }
    if (state.winnerId === null) throw new Error(`Không có người thắng ở seed ${seed}`)
    if (seats.includes(state.winnerId)) wins++
    if (duel && seed % 500 === 0) console.error(`Đã chạy ${seed}/${games} ván`)
  }
  return wins
}

const percent = new Intl.NumberFormat('vi-VN', { style: 'percent', minimumFractionDigits: 2 })
function wilson95(rate: number) {
  const z = 1.96
  const adjusted = z ** 2 / games
  const center = rate + adjusted / 2
  const radius = z * Math.sqrt((rate * (1 - rate) + adjusted / 4) / games)
  return [center - radius, center + radius].map(x => percent.format(x / (1 + adjusted))).join(' – ')
}

const results = variants.map(({ label, config }) => ({ label, wins: simulate(config) }))
if (duel) results.push({ label: 'Bot cũ', wins: games - results[0].wins })
console.table(results.map(({ label, wins }) => ({
  'Cấu hình': label,
  'Số ván thắng': wins,
  'Tỷ lệ thắng': percent.format(wins / games),
  'KTC 95% (Wilson)': wilson95(wins / games),
})))
