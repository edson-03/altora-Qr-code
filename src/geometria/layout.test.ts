import { describe, expect, test } from 'vitest'
import type { Formato } from './editor.ts'
import { avisosLayout, dentroDoFormato } from './layout.ts'

const ret: Formato = { tipo: 'retangulo', largura: 80, altura: 100, raio: 10 }
const circ: Formato = { tipo: 'circulo', largura: 60, altura: 0, raio: 0 }
const mesa = { largura: 220, profundidade: 220 }

describe('dentroDoFormato', () => {
  test('retângulo arredondado respeita o canto', () => {
    expect(dentroDoFormato(ret, 0, 0)).toBe(true)
    expect(dentroDoFormato(ret, 40, 0)).toBe(true)
    expect(dentroDoFormato(ret, 40, 50)).toBe(false) // canto cortado pelo arredondamento
    expect(dentroDoFormato(ret, 37, 47)).toBe(true)
  })
  test('círculo', () => {
    expect(dentroDoFormato(circ, 30, 0)).toBe(true)
    expect(dentroDoFormato(circ, 22, 22)).toBe(false)
  })
})

describe('avisosLayout', () => {
  test('sem avisos quando está tudo certo', () => {
    expect(avisosLayout(ret, { titulo: [-20, 40, 20, 45], qr: [-25, -25, 25, 25] }, mesa)).toEqual([])
  })
  test('sobreposição', () => {
    const avisos = avisosLayout(ret, { titulo: [-20, 20, 20, 30], qr: [-25, -25, 25, 25] }, mesa)
    expect(avisos).toEqual([expect.stringMatching(/Título e QR estão se sobrepondo/)])
  })
  test('elemento fora da placa, inclusive no círculo', () => {
    expect(avisosLayout(ret, { icone: [30, 0, 45, 10] }, mesa)).toEqual([expect.stringMatching(/Ícone sai da placa/)])
    // Caixa que cabe no quadrado envolvente, mas não no círculo.
    expect(avisosLayout(circ, { qr: [-25, -25, 25, 25] }, mesa)).toEqual([expect.stringMatching(/QR sai da placa/)])
  })
  test('mesa: aceita girar 90°', () => {
    expect(avisosLayout({ ...ret, largura: 250, altura: 150 }, {}, { largura: 160, profundidade: 260 })).toEqual([])
    expect(avisosLayout({ ...ret, largura: 250, altura: 250 }, {}, mesa)).toEqual([expect.stringMatching(/não cabe na mesa/)])
  })
})
