import { expect, test } from 'vitest'
import { lerIconeSVG } from './svg.ts'
import { areaComSinal } from './texto.ts'

test('triângulo com a ponta para cima no SVG continua com a ponta para cima (sem espelhar)', () => {
  const r = lerIconeSVG('<svg xmlns="http://www.w3.org/2000/svg"><path d="M5 0 L10 10 L0 10 Z"/></svg>')
  if ('erro' in r) throw new Error(r.erro)
  expect(r.largura).toBeCloseTo(10)
  expect(r.altura).toBeCloseTo(10)
  const [contorno] = r.contornos
  const ponta = contorno.reduce((a, b) => (b[1] > a[1] ? b : a))
  expect(ponta[0]).toBeCloseTo(5)
  expect(ponta[1]).toBeCloseTo(10)
  expect(areaComSinal(contorno)).toBeGreaterThan(0)
})

test('forma com furo: externo anti-horário e furo horário', () => {
  const r = lerIconeSVG(
    '<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="M0 0 H20 V20 H0 Z M5 5 H15 V15 H5 Z"/></svg>',
  )
  if ('erro' in r) throw new Error(r.erro)
  expect(r.contornos).toHaveLength(2)
  const areas = r.contornos.map(areaComSinal).sort((a, b) => a - b)
  expect(areas[0]).toBeCloseTo(-100)
  expect(areas[1]).toBeCloseTo(400)
})

test('linhas só de contorno são ignoradas com aviso', () => {
  const r = lerIconeSVG(
    '<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/><line x1="0" y1="0" x2="10" y2="10" fill="none" stroke="black"/></svg>',
  )
  if ('erro' in r) throw new Error(r.erro)
  expect(r.avisos).toHaveLength(1)
  expect(lerIconeSVG('<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0 L10 10" fill="none" stroke="black"/></svg>')).toEqual({
    erro: expect.stringMatching(/só tem linhas de contorno/),
  })
})
