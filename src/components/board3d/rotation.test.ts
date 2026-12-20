import { expect, it } from 'vitest'
import { dragView, initialView, turn } from './rotation'

it('xoay trái rồi phải trả lại góc ban đầu', () => {
  const view = dragView(initialView, 100, 25)
  expect(view).toEqual({ spin: -45, tilt: 37 })
  expect(turn(view, -1).spin).toBe(-135)
  expect(turn(turn(view, -1), 1)).toEqual(view)
})

it('giữ góc nghiêng trong khoảng 22 đến 68 độ', () => {
  expect(dragView(initialView, 0, 1000).tilt).toBe(22)
  expect(dragView(initialView, 0, -1000).tilt).toBe(68)
})
