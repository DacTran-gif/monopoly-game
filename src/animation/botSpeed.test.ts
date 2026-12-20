import { expect, it } from 'vitest'
import { actionScale, botDelays, botSpeeds, nextBotSpeed, readBotSpeed } from './botSpeed'

it('dùng tốc độ Thường cho cài đặt cũ hoặc không hợp lệ', () => {
  expect(readBotSpeed(undefined)).toBe('Thường')
  expect(readBotSpeed('khác')).toBe('Thường')
  expect(readBotSpeed('Nhanh')).toBe('Nhanh')
})

it('xoay vòng tốc độ và dùng đúng thời gian chờ', () => {
  expect(botSpeeds.map(nextBotSpeed)).toEqual(['Thường', 'Nhanh', 'Chậm'])
  expect(botSpeeds.map(speed => botDelays[speed])).toEqual([1200, 650, 200])
})

it('chỉ rút ngắn hoạt ảnh của bot ở mức Nhanh', () => {
  expect(botSpeeds.map(speed => actionScale(speed, true))).toEqual([1, 1, 0.3])
  expect(botSpeeds.map(speed => actionScale(speed, false))).toEqual([1, 1, 1])
})
