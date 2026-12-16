// @vitest-environment node
import { readFileSync } from 'node:fs'
import Module, { type ManifoldToplevel } from 'manifold-3d'
import { parse, type Font } from 'opentype.js'
import { beforeAll, describe, expect, test } from 'vitest'
import { stlBinario } from '../exportar/stl.ts'
import { gerarMatriz, type MatrizQR } from '../qr/matriz.ts'
import { lerNumero, PADRAO, retangulosQR, semaforo, validarParametros } from './medidas.ts'
import { gerarPlaca, type Malha } from './placa.ts'

let wasm: ManifoldToplevel
let fonte: Font

beforeAll(async () => {
  wasm = await Module()
  wasm.setup()
  const arquivo = readFileSync('node_modules/@fontsource/roboto/files/roboto-latin-700-normal.woff')
  fonte = parse(arquivo.buffer.slice(arquivo.byteOffset, arquivo.byteOffset + arquivo.byteLength))
})

/** Cada aresta precisa aparecer em exatamente 2 triângulos, uma vez em cada sentido. */
function malhaFechada({ vertices, triangulos }: Malha): boolean {
  const chave = (i: number) => `${vertices[i * 3]},${vertices[i * 3 + 1]},${vertices[i * 3 + 2]}`
  const arestas = new Map<string, number>()
  for (let t = 0; t < triangulos.length; t += 3) {
    for (let k = 0; k < 3; k++) {
      const a = chave(triangulos[t + k])
      const b = chave(triangulos[t + ((k + 1) % 3)])
      arestas.set(`${a}|${b}`, (arestas.get(`${a}|${b}`) ?? 0) + 1)
    }
  }
  for (const [aresta, n] of arestas) {
    const [a, b] = aresta.split('|')
    if (n !== 1 || arestas.get(`${b}|${a}`) !== 1) return false
  }
  return true
}

function caixa({ vertices }: Malha) {
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < vertices.length; i++) {
    min[i % 3] = Math.min(min[i % 3], vertices[i])
    max[i % 3] = Math.max(max[i % 3], vertices[i])
  }
  return { min, max }
}

const matrizQR = gerarMatriz('https://meusite.com.br')

describe('plaquinha sem texto', () => {
  test('medidas, volume e malha fechada', () => {
    const p = { ...PADRAO }
    const placa = gerarPlaca(wasm, matrizQR, p, null)
    const { min, max } = caixa(placa.malha)
    expect(min[0]).toBeCloseTo(0, 3)
    expect(min[1]).toBeCloseTo(0, 3)
    expect(min[2]).toBeCloseTo(0, 3)
    expect(max[0]).toBeCloseTo(40, 3)
    expect(max[1]).toBeCloseTo(40, 3)
    expect(max[2]).toBeCloseTo(1.6, 3)
    expect(placa.medidas).toEqual({ largura: 40, altura: 40, espessuraTotal: 1.6 })

    const escuros = matrizQR.modulos.flat().filter(Boolean).length
    const esperado = 40 * 40 * 1 + escuros * placa.modulo ** 2 * 0.6
    expect(placa.volume).toBeGreaterThan(0)
    expect(Math.abs(placa.volume - esperado) / esperado).toBeLessThan(0.01)
    expect(malhaFechada(placa.malha)).toBe(true)
  })

  test('módulos que só se tocam na diagonal continuam com malha fechada', () => {
    // Tabuleiro de xadrez dentro da margem: todo módulo escuro toca os vizinhos só pelos cantos.
    const lado = 17
    const modulos = Array.from({ length: lado }, (_, l) =>
      Array.from({ length: lado }, (_, c) => l >= 4 && c >= 4 && l < lado - 4 && c < lado - 4 && (l + c) % 2 === 0),
    )
    const matriz: MatrizQR = { lado, modulos }
    const placa = gerarPlaca(wasm, matriz, { ...PADRAO, largura: 17 }, null)
    expect(malhaFechada(placa.malha)).toBe(true)
    expect(placa.volume).toBeGreaterThan(17 * 17 * 1)
  })
})

describe('partes separadas para o 3MF', () => {
  test('base e QR fechados, alinhados e com volume somando o total', () => {
    const placa = gerarPlaca(wasm, matrizQR, { ...PADRAO, texto: 'Oi' }, fonte)
    const { base, qr } = placa.partes
    expect(malhaFechada(base.malha)).toBe(true)
    expect(malhaFechada(qr.malha)).toBe(true)
    expect(base.volume).toBeGreaterThan(0)
    expect(qr.volume).toBeGreaterThan(0)
    expect(base.volume + qr.volume).toBeCloseTo(placa.volume, 3)

    const cb = caixa(base.malha)
    const cq = caixa(qr.malha)
    expect(cb.min[2]).toBeCloseTo(0, 4)
    expect(cb.max[2]).toBeCloseTo(1, 4)
    expect(cq.min[2]).toBeCloseTo(1, 4) // o QR começa onde a base termina
    expect(cq.max[2]).toBeCloseTo(1.6, 4)
    expect(cb.max[1]).toBeCloseTo(placa.medidas.altura, 3)
    // O relevo fica dentro da base, vista de cima.
    expect(cq.min[0]).toBeGreaterThanOrEqual(cb.min[0])
    expect(cq.max[0]).toBeLessThanOrEqual(cb.max[0])
    expect(cq.min[1]).toBeGreaterThanOrEqual(cb.min[1])
    expect(cq.max[1]).toBeLessThanOrEqual(cb.max[1])
  })
})

describe('orientação: QR não espelhado', () => {
  test('linha 0 no alto e coluna 0 à esquerda', () => {
    const modulo = 1
    const rets = retangulosQR(matrizQR, modulo, matrizQR.lado)
    const dentro = (x: number, y: number) => rets.some(([x0, y0, x1, y1]) => x > x0 && x < x1 && y > y0 && y < y1)
    matrizQR.modulos.forEach((linha, l) =>
      linha.forEach((escuro, c) => {
        expect(dentro(c + 0.5, matrizQR.lado - l - 0.5)).toBe(escuro)
      }),
    )
  })

  test('na peça, os três quadrados de posição ficam em cima-esquerda, cima-direita e embaixo-esquerda', () => {
    const p = { ...PADRAO }
    const placa = gerarPlaca(wasm, matrizQR, p, null)
    const m = placa.modulo
    const altoEm = (x: number, y: number) => {
      // Verifica se existe vértice no topo do relevo perto do ponto, olhando de cima.
      const { vertices } = placa.malha
      for (let i = 0; i < vertices.length; i += 3) {
        if (Math.abs(vertices[i + 2] - 1.6) < 1e-4 && Math.abs(vertices[i] - x) < m / 2 && Math.abs(vertices[i + 1] - y) < m / 2) return true
      }
      return false
    }
    const L = 40
    // Cantos externos dos quadrados de posição (começam após a margem de 4 módulos).
    expect(altoEm(4 * m, L - 4 * m)).toBe(true) // cima-esquerda
    expect(altoEm(L - 4 * m, L - 4 * m)).toBe(true) // cima-direita
    expect(altoEm(4 * m, 4 * m)).toBe(true) // embaixo-esquerda
  })
})

describe('plaquinha com texto', () => {
  test('a placa cresce para baixo e continua fechada', () => {
    const semTexto = gerarPlaca(wasm, matrizQR, PADRAO, null)
    const placa = gerarPlaca(wasm, matrizQR, { ...PADRAO, texto: 'Ação' }, fonte)
    expect(placa.alturaLetra).toBeCloseTo(4.8, 1)
    expect(placa.medidas.altura).toBeCloseTo(40 + 2 * placa.alturaLetra!, 3)
    const { max } = caixa(placa.malha)
    expect(max[1]).toBeCloseTo(placa.medidas.altura, 3)
    expect(placa.volume).toBeGreaterThan(semTexto.volume + 40 * 2 * placa.alturaLetra! * 1)
    expect(malhaFechada(placa.malha)).toBe(true)
  })

  test('texto longo é reduzido para caber na largura', () => {
    const placa = gerarPlaca(wasm, matrizQR, { ...PADRAO, texto: 'Um texto bem comprido para a placa' }, fonte)
    expect(placa.alturaLetra!).toBeLessThan(4.8)
    const { min, max } = caixa(placa.malha)
    expect(min[0]).toBeCloseTo(0, 3)
    expect(max[0]).toBeCloseTo(40, 3)
  })
})

describe('medidas', () => {
  test('semáforo', () => {
    expect(semaforo(0.9)).toBe('verde')
    expect(semaforo(0.89)).toBe('amarelo')
    expect(semaforo(0.7)).toBe('amarelo')
    expect(semaforo(0.69)).toBe('vermelho')
  })
  test('validação e vírgula decimal', () => {
    expect(lerNumero('0,6')).toBe(0.6)
    expect(lerNumero('abc')).toBeNaN()
    expect(validarParametros(PADRAO)).toEqual([])
    expect(validarParametros({ ...PADRAO, largura: 10 })).toHaveLength(1)
    expect(validarParametros({ ...PADRAO, espessura: NaN, relevo: 4 })).toHaveLength(2)
    expect(() => gerarPlaca(wasm, matrizQR, { ...PADRAO, largura: 300 }, null)).toThrow(/Largura/)
  })
})

describe('STL binário', () => {
  test('cabeçalho, quantidade e tamanho', () => {
    const placa = gerarPlaca(wasm, matrizQR, PADRAO, null)
    const stl = stlBinario(placa.malha)
    const n = placa.malha.triangulos.length / 3
    const dv = new DataView(stl)
    expect(stl.byteLength).toBe(84 + 50 * n)
    expect(dv.getUint32(80, true)).toBe(n)
    // Primeiro vértice do primeiro triângulo confere com a malha.
    const v = placa.malha.triangulos[0] * 3
    expect(dv.getFloat32(84 + 12, true)).toBeCloseTo(placa.malha.vertices[v], 5)
  })
})
