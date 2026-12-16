// @vitest-environment node
import { readFileSync } from 'node:fs'
import Module, { type ManifoldToplevel } from 'manifold-3d'
import { parse, type Font } from 'opentype.js'
import { beforeAll, describe, expect, test } from 'vitest'
import { gerarMatriz } from '../qr/matriz.ts'
import { calcularNfc, CONFIG_PADRAO, comprimentoSuporte, SUPORTE, validarConfig, type ConfigPlaca } from './editor.ts'
import { caixa, malhaFechada } from './malhaTeste.ts'
import { gerarPlacaEditor, larguraRasgo, type IconeContornos } from './placaEditor.ts'

let wasm: ManifoldToplevel
let fonte: Font

beforeAll(async () => {
  wasm = await Module()
  wasm.setup()
  const arquivo = readFileSync('node_modules/@fontsource/roboto/files/roboto-latin-700-normal.woff')
  fonte = parse(arquivo.buffer.slice(arquivo.byteOffset, arquivo.byteOffset + arquivo.byteLength))
})

const matriz = gerarMatriz('https://meusite.com.br')
const semElementos: ConfigPlaca = {
  ...CONFIG_PADRAO,
  titulo: { ...CONFIG_PADRAO.titulo, ativo: false },
  subtitulo: { ...CONFIG_PADRAO.subtitulo, ativo: false },
  qr: { ...CONFIG_PADRAO.qr, ativo: false },
}

// Quadrado de 10 com um furo quadrado de 4 no meio (externo anti-horário, furo horário).
const iconeQuadrado: IconeContornos = {
  largura: 10,
  altura: 10,
  contornos: [
    [[0, 0], [10, 0], [10, 10], [0, 10]],
    [[3, 3], [3, 7], [7, 7], [7, 3]],
  ],
}

describe('formatos', () => {
  test('retângulo arredondado: medidas, malha fechada e área menor que o retângulo cheio', () => {
    const p = gerarPlacaEditor(wasm, semElementos, null, null, null)
    expect(p.partes).toHaveLength(1)
    const { min, max } = caixa(p.partes[0].malha)
    expect(min).toEqual([0, 0, 0].map((v) => expect.closeTo(v, 3)))
    expect(max[0]).toBeCloseTo(80, 3)
    expect(max[1]).toBeCloseTo(110, 3)
    expect(max[2]).toBeCloseTo(2, 3)
    expect(malhaFechada(p.partes[0].malha)).toBe(true)
    const esperado = (80 * 110 - (4 - Math.PI) * 25) * 2
    expect(p.volume).toBeCloseTo(esperado, 0)
  })

  test('quadrado sem canto arredondado', () => {
    const p = gerarPlacaEditor(wasm, { ...semElementos, formato: { tipo: 'quadrado', largura: 50, altura: 999, raio: 0 } }, null, null, null)
    expect(p.medidas).toEqual({ largura: 50, altura: 50, espessuraTotal: 2 })
    expect(p.volume).toBeCloseTo(50 * 50 * 2, 3)
  })

  test('círculo', () => {
    const p = gerarPlacaEditor(wasm, { ...semElementos, formato: { tipo: 'circulo', largura: 60, altura: 0, raio: 0 } }, null, null, null)
    const { max } = caixa(p.partes[0].malha)
    expect(max[0]).toBeCloseTo(60, 3)
    expect(max[1]).toBeCloseTo(60, 3)
    expect(Math.abs(p.volume - Math.PI * 30 * 30 * 2) / p.volume).toBeLessThan(0.002)
    expect(malhaFechada(p.partes[0].malha)).toBe(true)
  })
})

describe('cores e partes', () => {
  test('uma parte por cor usada, fechadas e alinhadas sobre a base', () => {
    const config: ConfigPlaca = {
      ...CONFIG_PADRAO,
      titulo: { ...CONFIG_PADRAO.titulo, cor: 2 },
      icone: { ...CONFIG_PADRAO.icone, ativo: true, x: 30, y: -42, largura: 8, cor: 3 },
    }
    const p = gerarPlacaEditor(wasm, config, matriz, fonte, iconeQuadrado)
    expect(p.partes.map((x) => x.nome)).toEqual(['Cor 1 (base)', 'Cor 2', 'Cor 3', 'Cor 4'])
    for (const parte of p.partes) {
      expect(malhaFechada(parte.malha)).toBe(true)
      expect(parte.volume).toBeGreaterThan(0)
    }
    for (const parte of p.partes.slice(1)) {
      const { min, max } = caixa(parte.malha)
      expect(min[2]).toBeCloseTo(2, 4)
      expect(max[2]).toBeCloseTo(2.6, 4)
    }
    expect(p.medidas.espessuraTotal).toBeCloseTo(2.6, 5)
  })

  test('elemento na cor da base se funde à base', () => {
    const config: ConfigPlaca = {
      ...semElementos,
      titulo: { ...CONFIG_PADRAO.titulo, cor: 0 },
    }
    const p = gerarPlacaEditor(wasm, config, null, fonte, null)
    expect(p.partes).toHaveLength(1)
    expect(caixa(p.partes[0].malha).max[2]).toBeCloseTo(2.6, 4)
    expect(malhaFechada(p.partes[0].malha)).toBe(true)
  })

  test('ícone: tamanho, posição e furo de dentro', () => {
    const config: ConfigPlaca = { ...semElementos, icone: { ...CONFIG_PADRAO.icone, ativo: true, x: 10, y: 20, largura: 20 } }
    const p = gerarPlacaEditor(wasm, config, null, null, iconeQuadrado)
    expect(p.caixas.icone).toEqual([0, 10, 20, 30])
    // Área do ícone: 20×20 menos o furo de 8×8, vezes o relevo.
    expect(p.partes[1].volume).toBeCloseTo((400 - 64) * 0.6, 3)
  })

  test('parte que sai da placa é cortada na borda', () => {
    const config: ConfigPlaca = { ...semElementos, icone: { ...CONFIG_PADRAO.icone, ativo: true, x: 40, y: 0, largura: 20 } }
    const p = gerarPlacaEditor(wasm, config, null, null, iconeQuadrado)
    const { max } = caixa(p.partes[1].malha)
    expect(max[0]).toBeCloseTo(80, 3)
    expect(p.partes[1].volume).toBeCloseTo((200 - 32) * 0.6, 3)
  })

  test('QR: caixa inclui a margem e o tamanho do módulo é o lado dividido pelo total de módulos', () => {
    const p = gerarPlacaEditor(wasm, { ...semElementos, qr: { ...CONFIG_PADRAO.qr, ativo: true } }, matriz, null, null)
    expect(p.caixas.qr).toEqual([-30, -30, 30, 30])
    expect(p.moduloQR).toBeCloseTo(60 / matriz.lado, 9)
  })
})

describe('validação', () => {
  test('padrão é válido e erros dizem o limite', () => {
    expect(validarConfig(CONFIG_PADRAO)).toEqual([])
    const erros = validarConfig({ ...CONFIG_PADRAO, formato: { ...CONFIG_PADRAO.formato, raio: 50 }, relevo: NaN })
    expect(erros).toHaveLength(2)
    expect(erros[0]).toMatch(/Raio do canto: use um valor de 0 a 40/)
    expect(() => gerarPlacaEditor(wasm, { ...CONFIG_PADRAO, espessura: 0.1 }, null, null, null)).toThrow(/Espessura/)
  })
})

// Área da placa padrão (80 × 110, canto de 5 mm).
const AREA_PLACA = 80 * 110 - (4 - Math.PI) * 25

describe('furo', () => {
  test('atravessa a base: volume cai o do cilindro e a malha continua fechada', () => {
    const config: ConfigPlaca = { ...semElementos, furo: { ativo: true, diametro: 5, x: 0, y: 48 } }
    const p = gerarPlacaEditor(wasm, config, null, null, null)
    const cilindro = Math.PI * 2.5 * 2.5 * 2
    expect(Math.abs(p.volume - (AREA_PLACA * 2 - cilindro)) / cilindro).toBeLessThan(0.01)
    expect(malhaFechada(p.partes[0].malha)).toBe(true)
    expect(p.caixas.furo).toEqual([-2.5, 45.5, 2.5, 50.5])
  })

  test('também corta o relevo que estiver no caminho', () => {
    const config: ConfigPlaca = { ...semElementos, icone: { ...CONFIG_PADRAO.icone, ativo: true, x: 0, y: 0, largura: 20 }, furo: { ativo: true, diametro: 4, x: -6, y: -6 } }
    const p = gerarPlacaEditor(wasm, config, null, null, iconeQuadrado)
    const relevo = (400 - 64) * 0.6 - Math.PI * 2 * 2 * 0.6
    expect(Math.abs(p.partes[1].volume - relevo) / relevo).toBeLessThan(0.01)
    for (const parte of p.partes) expect(malhaFechada(parte.malha)).toBe(true)
  })
})

describe('NFC', () => {
  test('alturas alinhadas às camadas e número da camada da pausa', () => {
    expect(calcularNfc(CONFIG_PADRAO.nfc)).toEqual({ diametroCavidade: 25.6, z0: 0.6, z1: 1.6, profundidade: 1, baseMinima: 2.2, camadaPausa: 8 })
    const fina = calcularNfc({ ...CONFIG_PADRAO.nfc, camada: 0.12 })
    expect(fina).toMatchObject({ z0: 0.36, profundidade: 1.08, z1: 1.44, baseMinima: 1.8, camadaPausa: 12 })
    expect(calcularNfc({ ...CONFIG_PADRAO.nfc, espessura: 0.5 })).toMatchObject({ profundidade: 0.6, z1: 1.2, camadaPausa: 6 })
  })

  test('cavidade fechada dentro da base: volume cai o do cilindro e topo e fundo ficam inteiros', () => {
    const config: ConfigPlaca = { ...semElementos, espessura: 3, nfc: { ...CONFIG_PADRAO.nfc, ativo: true } }
    const p = gerarPlacaEditor(wasm, config, null, null, null)
    const cilindro = Math.PI * 12.8 * 12.8 * 1
    expect(Math.abs(p.volume - (AREA_PLACA * 3 - cilindro)) / cilindro).toBeLessThan(0.005)
    expect(malhaFechada(p.partes[0].malha)).toBe(true)
    expect(p.nfc?.camadaPausa).toBe(8)

    // Vértices da cavidade só nas alturas 0,6 e 1,6 mm; nada abre para o fundo ou o topo.
    const { vertices } = p.partes[0].malha
    const alturas = new Set<number>()
    for (let i = 2; i < vertices.length; i += 3) alturas.add(Math.round(vertices[i] * 1000) / 1000)
    expect([...alturas].sort((a, b) => a - b)).toEqual([0, 0.6, 1.6, 3])
  })

  test('recusa cavidade que atravessaria a peça', () => {
    const nfc = { ...CONFIG_PADRAO.nfc, ativo: true }
    expect(validarConfig({ ...semElementos, espessura: 2, nfc })).toEqual([expect.stringMatching(/pelo menos 2,2 mm/)])
    expect(validarConfig({ ...semElementos, espessura: 3, nfc: { ...nfc, x: 30 } })).toEqual([expect.stringMatching(/borda/)])
    expect(
      validarConfig({ ...semElementos, espessura: 3, nfc, furo: { ativo: true, diametro: 5, x: 0, y: 14 } }),
    ).toEqual([expect.stringMatching(/furo encosta/)])
    expect(validarConfig({ ...semElementos, espessura: 3, nfc, furo: { ativo: true, diametro: 5, x: 0, y: 48 } })).toEqual([])
    expect(() => gerarPlacaEditor(wasm, { ...semElementos, nfc }, null, null, null)).toThrow(/NFC/)
  })
})

describe('base de mesa', () => {
  test('peça separada, fechada, ao lado da placa e com o rasgo da largura certa', () => {
    const p = gerarPlacaEditor(wasm, { ...semElementos, suporte: { ativo: true } }, null, null, null)
    expect(p.suporte).not.toBeNull()
    const s = p.suporte!
    expect(malhaFechada(s.malha)).toBe(true)
    const L = comprimentoSuporte(80)
    const { min, max } = caixa(s.malha)
    expect(min[0]).toBeCloseTo(80 + SUPORTE.espaco, 3)
    expect(max[0]).toBeCloseTo(80 + SUPORTE.espaco + L, 3)
    expect(max[1]).toBeCloseTo(SUPORTE.profundidade, 3)
    expect(max[2]).toBeCloseTo(SUPORTE.altura, 3)
    expect(larguraRasgo(2)).toBeCloseTo(2.4, 9)
    // Rasgo inclinado: área do corte = largura × fundo / cos(10°).
    const corte = L * 2.4 * (SUPORTE.rasgo / Math.cos((SUPORTE.inclinacao * Math.PI) / 180))
    expect(s.volume).toBeCloseTo(L * SUPORTE.profundidade * SUPORTE.altura - corte, 2)
  })
})
