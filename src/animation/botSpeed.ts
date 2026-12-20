export const botSpeeds = ['Chậm', 'Thường', 'Nhanh'] as const
export type BotSpeed = typeof botSpeeds[number]
export const botDelays = { Chậm: 1200, Thường: 650, Nhanh: 200 }

export function readBotSpeed(value: unknown): BotSpeed {
  return botSpeeds.find(speed => speed === value) ?? 'Thường'
}

export function nextBotSpeed(speed: BotSpeed): BotSpeed {
  return botSpeeds[(botSpeeds.indexOf(speed) + 1) % botSpeeds.length]
}

export function actionScale(speed: BotSpeed, isBot: boolean) {
  return isBot && speed === 'Nhanh' ? 0.3 : 1
}
