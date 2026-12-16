// @vitest-environment node
import { readFileSync } from 'node:fs'
import Module, { type ManifoldToplevel } from 'manifold-3d'
import { parse, type Font } from 'opentype.js'
import { beforeAll, describe, expect, test } from 'vitest'
import { arranjar } from './arranjo.ts'
import { CHAVEIRO_PADRAO, gerarChaveiros, larguraTexto, lerNomes } from './chaveiros.ts'
import { dentroDoFormato, PAREDE_ARGOLA, validarConfig, type ConfigPlaca, type Formato } from './editor.ts'
import { caixa, malhaFechada } from './malhaTeste.ts'
import { gerarPlacaEditor } from './placaEditor.ts'

let wasm: ManifoldToplevel
let fonte: Font

beforeAll(async () => {
  wasm = await Module()
  wasm.setup()
  const arquivo = readFileSync('node_modules/@fontsource/roboto/files/roboto-latin-700-normal.woff')
  fonte = parse(arquivo.buffer.slice(arquivo.byteOffset, arquivo.byteOffset + arquivo.byteLength))
})

const mesa = { largura: 220, profundidade: 220 }
const semTexto: ConfigPlaca = { ...CHAVEIRO_PADRAO, titulo: { ...CHAVEIRO_PADRAO.titulo, ativo: false } }
const gota: Formato = { tipo: 'gota', largura: 30, altura: 45, raio: 5 }

describe('gota', () => {
  test('pontos dentro e fora', () => {
    expect(dentroDoFormato(gota, 0, -22.4)).toBe(true) // fundo do círculo grande
    expect(dentroDoFormato(gota, 0, 22.4)).toBe(true) // ponta
    expect(dentroDoFormato(gota, 0, 23)).toBe(false)
    expect(dentroDoFormato(gota, 14.9, -7.5)).toBe(true) // lateral do círculo grande
    expect(dentroDoFormato(gota, 6, 15)).toBe(false) // ao lado da ponta
    expect(dentroDoFormato(gota, 8, 5)).toBe(true) // na faixa entre os círculos
  })

  test('malha fechada, medidas certas e furo da argola dentro da ponta', () => {
    const semArgola = gerarPlacaEditor(wasm, { ...semTexto, formato: gota, argola: { ...semTexto.argola, ativo: false } }, null, null, null)
    const comArgola = gerarPlacaEditor(wasm, { ...semTexto, formato: gota }, null, null, null)
    expect(comArgola.medidas.largura).toBeCloseTo(30, 3)
    expect(comArgola.medidas.altura).toBeCloseTo(45, 3)
    expect(malhaFechada(comArgola.partes[0].malha)).toBe(true)
    const furo = Math.PI * 2.5 * 2.5 * 3
    expect(Math.abs(semArgola.volume - comArgola.volume - furo) / furo).toBeLessThan(0.01)
  })

  test('validação: altura maior que a largura', () => {
    expect(validarConfig({ ...semTexto, formato: { ...gota, altura: 30 } })).toContainEqual(expect.stringMatching(/altura precisa ser maior/))
  })
})

describe('argola', () => {
  for (const [nome, formato] of [
    ['retângulo', CHAVEIRO_PADRAO.formato],
    ['círculo', { tipo: 'circulo', largura: 30, altura: 0, raio: 0 } as Formato],
  ] as const) {
    for (const diametro of [4, 6]) {
      test(`${nome} com furo de ${diametro} mm: malha fechada, aba com parede de ${PAREDE_ARGOLA} mm e furo do tamanho certo`, () => {
        const config = { ...semTexto, formato, argola: { ...semTexto.argola, diametro } }
        const semFuro = gerarPlacaEditor(wasm, { ...config, argola: { ...config.argola, ativo: false } }, null, null, null)
        const p = gerarPlacaEditor(wasm, config, null, null, null)
        expect(malhaFechada(p.partes[0].malha)).toBe(true)
        // A aba à esquerda aumenta a largura em: diâmetro/2 (centro do furo fora da borda) + raio externo.
        const esperado = semFuro.medidas.largura + diametro / 2 + diametro / 2 + PAREDE_ARGOLA
        expect(p.medidas.largura).toBeCloseTo(esperado, 1)
        const { min } = caixa(p.partes[0].malha)
        expect(min[0]).toBeCloseTo(0, 3)
      })
    }
  }

  test('limites do furo: 4 a 6 mm', () => {
    expect(validarConfig({ ...semTexto, argola: { ...semTexto.argola, diametro: 3 } })).toContainEqual(expect.stringMatching(/Argola/))
    expect(validarConfig({ ...semTexto, argola: { ...semTexto.argola, diametro: 6.5 } })).toContainEqual(expect.stringMatching(/Argola/))
  })

  test('argola no topo', () => {
    const p = gerarPlacaEditor(wasm, { ...semTexto, argola: { ...semTexto.argola, lado: 'topo' } }, null, null, null)
    expect(p.medidas.largura).toBeCloseTo(55, 3)
    expect(p.medidas.altura).toBeCloseTo(20 + 5 + PAREDE_ARGOLA, 1)
    expect(malhaFechada(p.partes[0].malha)).toBe(true)
  })
})

describe('texto ajustado', () => {
  test('nome longo diminui a letra e não sai da peça', () => {
    const lote = gerarChaveiros(wasm, CHAVEIRO_PADRAO, ['Ana', 'Maria Eduarda dos Santos'], null, fonte, null, mesa)
    const [curto, longo] = lote.chaveiros
    expect(curto.alturaLetra).toBeCloseTo(9, 1)
    expect(longo.alturaLetra!).toBeLessThan(9)
    const relevo = caixa(longo.partes[1].malha)
    const base = caixa(longo.partes[0].malha)
    const larguraUtil = larguraTexto(CHAVEIRO_PADRAO.formato)
    expect(relevo.max[0] - relevo.min[0]).toBeLessThanOrEqual(larguraUtil + 0.01)
    expect(relevo.max[0]).toBeLessThan(base.max[0])
  })
})

describe('vários chaveiros na mesa', () => {
  test('5 nomes geram 5 chaveiros sem sobreposição e com pelo menos 5 mm entre eles', () => {
    const nomes = lerNomes('Ana\nBruno\n\n  Carla  \nDavi\nEva\n')
    expect(nomes).toEqual(['Ana', 'Bruno', 'Carla', 'Davi', 'Eva'])
    const lote = gerarChaveiros(wasm, CHAVEIRO_PADRAO, nomes, null, fonte, null, mesa)
    expect(lote.chaveiros).toHaveLength(5)
    expect(lote.cabem).toBe(5)

    const caixas = lote.chaveiros.map((c) => caixa(c.partes[0].malha))
    for (let i = 0; i < caixas.length; i++) {
      for (let k = i + 1; k < caixas.length; k++) {
        const a = caixas[i]
        const b = caixas[k]
        const folgaX = Math.max(b.min[0] - a.max[0], a.min[0] - b.max[0])
        const folgaY = Math.max(b.min[1] - a.max[1], a.min[1] - b.max[1])
        expect(Math.max(folgaX, folgaY)).toBeGreaterThanOrEqual(5 - 1e-3)
      }
    }
    for (const c of lote.chaveiros) for (const parte of c.partes) expect(malhaFechada(parte.malha)).toBe(true)
    expect(lote.chaveiros.map((c) => c.partes.length)).toEqual([2, 2, 2, 2, 2])
  })

  test('avisa quantos cabem quando a mesa é pequena', () => {
    const tamanhos = Array.from({ length: 6 }, () => ({ largura: 60, altura: 20 }))
    // Mesa de 130 × 50: 2 por linha (60 + 5 + 60), 2 linhas (20 + 5 + 20) = 4.
    expect(arranjar(tamanhos, { largura: 130, profundidade: 50 }).cabem).toBe(4)
    expect(arranjar(tamanhos, { largura: 130, profundidade: 50 }).posicoes[2]).toEqual([0, 25])
  })

  test('lista muito grande é recusada', () => {
    const nomes = Array.from({ length: 51 }, (_, i) => `N${i}`)
    expect(() => gerarChaveiros(wasm, CHAVEIRO_PADRAO, nomes, null, fonte, null, mesa)).toThrow(/limite é 50/)
  })
})
