import type { CrossSection, Manifold, ManifoldToplevel } from 'manifold-3d'
import type { Font } from 'opentype.js'
import type { MatrizQR } from '../qr/matriz.ts'
import {
  calcularNfc,
  centroArgola,
  circulosGota,
  comprimentoSuporte,
  raioExternoArgola,
  dimensoes,
  SUPORTE,
  validarConfig,
  type CalculoNfc,
  type ConfigPlaca,
  type IndiceCor,
  type NomeElemento,
} from './editor.ts'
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
  /** Base de mesa, já posicionada ao lado da placa. */
  suporte: { malha: Malha; volume: number } | null
  nfc: CalculoNfc | null
  /** Altura real da letra (mm), depois de ajustar à largura máxima. */
  alturasTexto: Partial<Record<'titulo' | 'subtitulo', number>>
}

const SEGMENTOS_CIRCULO = 96
const SEGMENTOS_FURO = 48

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

  const alturasTexto: PlacaEditor['alturasTexto'] = {}
  for (const nome of ['titulo', 'subtitulo'] as const) {
    const t = c[nome]
    if (!t.ativo || !t.texto.trim() || !fonte) continue
    const { contornos, alturaLetra } = contornosTexto(fonte, t.texto.trim(), t.altura, t.larguraMax ?? Infinity)
    alturasTexto[nome] = alturaLetra
    incluir(nome, t.cor, contornos.map((ct) => ct.map(([x, y]) => [x + t.x, y + t.y - alturaLetra / 2] as Ponto)))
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

  if (c.furo.ativo) {
    const r = c.furo.diametro / 2
    caixas.furo = [c.furo.x - r, c.furo.y - r, c.furo.x + r, c.furo.y + r]
  }

  const lixo: (Manifold | CrossSection)[] = []
  const g = <T extends Manifold | CrossSection>(o: T) => (lixo.push(o), o)
  try {
    const f = c.formato
    let contorno: CrossSection
    if (f.tipo === 'circulo') contorno = g(wasm.CrossSection.circle(largura / 2, SEGMENTOS_CIRCULO))
    else if (f.tipo === 'gota') {
      const { R, yGrande, r, yPonta } = circulosGota(f)
      const grande = g(g(wasm.CrossSection.circle(R, SEGMENTOS_CIRCULO)).translate([0, yGrande]))
      const ponta = g(g(wasm.CrossSection.circle(r, SEGMENTOS_CIRCULO)).translate([0, yPonta]))
      contorno = g(wasm.CrossSection.hull([grande, ponta]))
    } else if (f.raio > 0) {
      const miolo = g(wasm.CrossSection.square([largura - 2 * f.raio, altura - 2 * f.raio], true))
      contorno = g(miolo.offset(f.raio, 'Round', 2, SEGMENTOS_CIRCULO))
    } else contorno = g(wasm.CrossSection.square([largura, altura], true))

    // Furos (o do usuário e o da argola): atravessam a base e qualquer relevo no caminho.
    const cilindroFuro = (d: number, x: number, y: number) =>
      g(g(wasm.Manifold.cylinder(c.espessura + c.relevo + 2, d / 2, d / 2, SEGMENTOS_FURO)).translate([x, y, -1]))
    const furos: Manifold[] = []
    if (c.furo.ativo) furos.push(cilindroFuro(c.furo.diametro, c.furo.x, c.furo.y))
    if (c.argola.ativo) {
      const [ax, ay] = centroArgola(f, c.argola)
      // Fora da gota, a argola é uma aba redonda que entra PAREDE_ARGOLA mm na peça.
      if (f.tipo !== 'gota') {
        const aba = g(g(wasm.CrossSection.circle(raioExternoArgola(c.argola.diametro), SEGMENTOS_CIRCULO)).translate([ax, ay]))
        contorno = g(contorno.add(aba))
      }
      furos.push(cilindroFuro(c.argola.diametro, ax, ay))
    }
    const furo = furos.length ? g(wasm.Manifold.union(furos)) : null

    // Os elementos são cortados no contorno da placa, para nada ficar no ar.
    const relevos: (Manifold | null)[] = porCor.map((polys) => {
      if (!polys.length) return null
      const secao = g(g(new wasm.CrossSection(polys)).intersect(contorno))
      if (secao.isEmpty()) return null
      let relevo = g(g(secao.extrude(c.relevo)).translate([0, 0, c.espessura]))
      if (furo) relevo = g(relevo.subtract(furo))
      return relevo.isEmpty() ? null : relevo
    })

    let base = g(contorno.extrude(c.espessura))
    if (relevos[0]) base = g(base.add(relevos[0]))
    if (furo) base = g(base.subtract(furo))

    // Cavidade do NFC: cilindro fechado dentro da base, alinhado às camadas.
    const nfc = c.nfc.ativo ? calcularNfc(c.nfc) : null
    if (nfc) {
      const r = nfc.diametroCavidade / 2
      const cavidade = g(g(wasm.Manifold.cylinder(nfc.profundidade, r, r, SEGMENTOS_CIRCULO)).translate([c.nfc.x, c.nfc.y, nfc.z0]))
      base = g(base.subtract(cavidade))
    }

    // A peça é movida para o canto ficar em (0, 0); com a aba da argola, a caixa cresce.
    const limites = contorno.bounds()
    const centro: [number, number, number] = [-limites.min[0], -limites.min[1], 0]
    const partes: ParteCor[] = []
    const adicionar = (m: Manifold, i: IndiceCor) => {
      const movida = g(m.translate(centro))
      if (movida.status() !== 'NoError') throw new Error(`Falha na geometria: ${movida.status()}`)
      partes.push({ nome: i === 0 ? 'Cor 1 (base)' : `Cor ${i + 1}`, indiceCor: i, malha: paraMalha(movida), volume: movida.volume() })
    }
    adicionar(base, 0)
    relevos.forEach((r, i) => i > 0 && r && adicionar(r, i as IndiceCor))

    let suporte: PlacaEditor['suporte'] = null
    if (c.suporte.ativo) {
      const s = g(g(baseDeMesa(wasm, largura, c.espessura, g)).translate([largura + SUPORTE.espaco, 0, 0]))
      if (s.status() !== 'NoError') throw new Error(`Falha na base de mesa: ${s.status()}`)
      suporte = { malha: paraMalha(s), volume: s.volume() }
    }

    const temRelevo = relevos.some(Boolean)
    return {
      partes,
      caixas,
      medidas: {
        largura: limites.max[0] - limites.min[0],
        altura: limites.max[1] - limites.min[1],
        espessuraTotal: c.espessura + (temRelevo ? c.relevo : 0),
      },
      volume: partes.reduce((s, p) => s + p.volume, 0),
      moduloQR,
      suporte,
      nfc,
      alturasTexto,
    }
  } finally {
    lixo.forEach((o) => o.delete())
  }
}

/** Largura do rasgo da base de mesa: espessura da base mais a folga. */
export const larguraRasgo = (espessura: number) => espessura + SUPORTE.folga

/**
 * Bloco com um rasgo inclinado para trás, onde a placa encaixa em pé.
 * Canto em (0, 0, 0); a frente da peça fica em Y = 0.
 */
function baseDeMesa(
  wasm: ManifoldToplevel,
  larguraPlaca: number,
  espessura: number,
  g: <T extends Manifold | CrossSection>(o: T) => T,
): Manifold {
  const { profundidade, altura, rasgo, inclinacao } = SUPORTE
  const comprimento = comprimentoSuporte(larguraPlaca)
  const s = larguraRasgo(espessura)
  const bloco = g(wasm.Manifold.cube([comprimento, profundidade, altura]))
  // Caixa do rasgo com o fundo centrado na origem; girar -10° em X inclina o topo para trás (+Y).
  const caixaRasgo = g(g(wasm.Manifold.cube([comprimento + 2, s, rasgo + altura])).translate([-1, -s / 2, 0]))
  const inclinada = g(g(caixaRasgo.rotate([-inclinacao, 0, 0])).translate([0, profundidade * 0.45, altura - rasgo]))
  return bloco.subtract(inclinada)
}
