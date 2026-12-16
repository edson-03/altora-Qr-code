import { expect, test } from 'vitest'
import { avisosDeCor, contraste, pesoPLA } from './cores.ts'

test('contraste da WCAG', () => {
  expect(contraste('#ffffff', '#000000')).toBeCloseTo(21, 5)
  expect(contraste('#000000', '#ffffff')).toBeCloseTo(21, 5)
  expect(contraste('#777777', '#777777')).toBeCloseTo(1, 5)
})

test('avisos de cor', () => {
  expect(avisosDeCor('#ffffff', '#000000')).toEqual([])
  expect(avisosDeCor('#ffffff', '#ffff00')).toHaveLength(1) // amarelo no branco: contraste baixo
  const invertido = avisosDeCor('#000000', '#ffffff')
  expect(invertido).toHaveLength(1)
  expect(invertido[0]).toMatch(/mais claro/)
})

test('peso em PLA', () => {
  expect(pesoPLA(1000)).toBeCloseTo(1.24, 5) // 1 cm³
  expect(pesoPLA(40 * 40 * 1)).toBeCloseTo(1.984, 5)
})
