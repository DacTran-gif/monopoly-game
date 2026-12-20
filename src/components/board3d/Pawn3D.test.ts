import { expect, it } from 'vitest'
import { pawnPoint } from './Pawn3D'

it('đặt quân cách mép trong 82% theo hướng từng cạnh', () => {
  expect([1, 11, 21, 31].map((i) => pawnPoint(i, 0, 1))).toEqual([
    [50, 82],
    [18, 50],
    [50, 18],
    [82, 50],
  ])
})

it('dàn quân đối xứng, cách nhau 24% và đảo hướng ở cạnh đối diện', () => {
  expect([0, 1, 2].map((slot) => pawnPoint(1, slot, 3))).toEqual([
    [26, 82],
    [50, 82],
    [74, 82],
  ])
  expect(pawnPoint(21, 0, 3)).toEqual([74, 18])
  expect(pawnPoint(31, 0, 2)).toEqual([82, 62])
})
