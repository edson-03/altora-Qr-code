import type { CrossSection, Manifold, ManifoldToplevel } from 'manifold-3d'
import type { Font } from 'opentype.js'
import type { MatrizQR } from '../qr/matriz.ts'
import { dimensoes, validarConfig, type ConfigPlaca, type IndiceCor, type NomeElemento } from './editor.ts'
import { caixaDe, type Caixas } from './layout.ts'
import { paraMalha, poligonosQR, type Malha } from './placa.ts'
import { contornosTexto, type Ponto } from './texto.ts'

export type IconeContornos = { contornos: Ponto[][]; largura: number; altura: number }

export type ParteCor = { nome: string; indiceCor: IndiceCor; malha: Malha; volume: number }

export type PlacaEditor = {
  /** Uma parte por cor usada; a primeira é a base (cor 1). */
  partes: ParteCor[]
  /** Caixas dos elementos, a partir do centro da placa. */
  caixas: Caixas
  medidas: { largura: number; altura: number; espessuraTotal: number }
  volume: number
  moduloQR: number | null
}

const SEGMENTOS_CIRCULO = 96

export function gerarPlacaEditor(
  wasm: ManifoldToplevel,
  c: ConfigPlaca,
  matriz: MatrizQR | null,
  fonte: Font | null,
  icone: IconeContornos | null,
): PlacaEditor {
  const erros = validarConfig(c)
  if (erros.length) throw new Error(erros.join(' '))
  const { largura, altura } = dimensoes(c.formato)

  // Polígonos de cada elemento, agrupados por cor.
  const porCor: Ponto[][][] = [[], [], [], []]
  const caixas: Caixas = {}
  const incluir = (nome: NomeElemento, cor: IndiceCor, polys: Ponto[][], caixa = caixaDe(polys)) => {
    if (!polys.length || !caixa) return
    porCor[cor].push(...polys)
    caixas[nome] = caixa
  }

  for (const nome of ['titulo', 'subtitulo'] as const) {
    const t = c[nome]
    if (!t.ativo || !t.texto.trim() || !fonte) continue
    const { contornos } = contornosTexto(fonte, t.texto.trim(), t.altura, Infinity)
    incluir(nome, t.cor, contornos.map((ct) => ct.map(([x, y]) => [x + t.x, y + t.y - t.altura / 2] as Ponto)))
  }

  let moduloQR: number | null = null
  if (c.qr.ativo && matriz) {
    const { x, y, tamanho } = c.qr
    moduloQR = tamanho / matriz.lado
    // A caixa do QR inclui a margem de 4 módulos.
    incluir('qr', c.qr.cor, poligonosQR(matriz, moduloQR, x - tamanho / 2, y + tamanho / 2), [
      x - tamanho / 2,
      y - tamanho / 2,
      x + tamanho / 2,
      y + tamanho / 2,
    ])
  }

  if (c.icone.ativo && icone && icone.largura > 0) {
    const { x, y, largura: l } = c.icone
    const s = l / icone.largura
    const h = icone.altura * s
    incluir('icone', c.icone.cor, icone.contornos.map((ct) => ct.map(([px, py]) => [px * s + x - l / 2, py * s + y - h / 2] as Ponto)))
  }

  const lixo: (Manifold | CrossSection)[] = []
  const g = <T extends Manifold | CrossSection>(o: T) => (lixo.push(o), o)
  try {
    const f = c.formato
    let contorno: CrossSection
    if (f.tipo === 'circulo') contorno = g(wasm.CrossSection.circle(largura / 2, SEGMENTOS_CIRCULO))
    else if (f.raio > 0) {
      const miolo = g(wasm.CrossSection.square([largura - 2 * f.raio, altura - 2 * f.raio], true))
      contorno = g(miolo.offset(f.raio, 'Round', 2, SEGMENTOS_CIRCULO))
    } else contorno = g(wasm.CrossSection.square([largura, altura], true))

    // Os elementos são cortados no contorno da placa, para nada ficar no ar.
    const relevos: (Manifold | null)[] = porCor.map((polys) => {
      if (!polys.length) return null
      const secao = g(g(new wasm.CrossSection(polys)).intersect(contorno))
      if (secao.isEmpty()) return null
      return g(g(secao.extrude(c.relevo)).translate([0, 0, c.espessura]))
    })

    let base = g(contorno.extrude(c.espessura))
    if (relevos[0]) base = g(base.add(relevos[0]))

    const centro: [number, number, number] = [largura / 2, altura / 2, 0]
    const partes: ParteCor[] = []
    const adicionar = (m: Manifold, i: IndiceCor) => {
      const movida = g(m.translate(centro))
      if (movida.status() !== 'NoError') throw new Error(`Falha na geometria: ${movida.status()}`)
      partes.push({ nome: i === 0 ? 'Cor 1 (base)' : `Cor ${i + 1}`, indiceCor: i, malha: paraMalha(movida), volume: movida.volume() })
    }
    adicionar(base, 0)
    relevos.forEach((r, i) => i > 0 && r && adicionar(r, i as IndiceCor))

    const temRelevo = relevos.some(Boolean)
    return {
      partes,
      caixas,
      medidas: { largura, altura, espessuraTotal: c.espessura + (temRelevo ? c.relevo : 0) },
      volume: partes.reduce((s, p) => s + p.volume, 0),
      moduloQR,
    }
  } finally {
    lixo.forEach((o) => o.delete())
  }
}
