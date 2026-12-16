import type { CrossSection, Manifold, ManifoldToplevel } from 'manifold-3d'
import type { Font } from 'opentype.js'
import type { MatrizQR } from '../qr/matriz.ts'
import { retangulosQR, tamanhoModulo, validarParametros, type ParametrosPlaca } from './medidas.ts'
import { contornosTexto, type Ponto } from './texto.ts'

/** Quanto cada módulo cresce para cada lado, para módulos que só se tocam na diagonal ficarem unidos. */
const FOLGA_DIAGONAL = 0.01
/** Altura da letra em relação à largura da placa. */
const LETRA_PROPORCAO = 0.12
export const LETRA_MINIMA = 4

export type Malha = { vertices: Float32Array; triangulos: Uint32Array }

export type Parte = { malha: Malha; volume: number }

export type Placa = {
  /** Peça unida, para o STL. */
  malha: Malha
  volume: number
  /** Partes separadas e alinhadas, uma por cor. O QR inclui o texto. */
  partes: { base: Parte; qr: Parte }
  medidas: { largura: number; altura: number; espessuraTotal: number }
  modulo: number
  alturaLetra: number | null
}

/** Gera a plaquinha: base e relevo (QR + texto) separados, e a peça unida. */
export function gerarPlaca(wasm: ManifoldToplevel, matriz: MatrizQR, p: ParametrosPlaca, fonte: Font | null): Placa {
  const erros = validarParametros(p)
  if (erros.length) throw new Error(erros.join(' '))

  const modulo = tamanhoModulo(p.largura, matriz.lado)
  const margem = 4 * modulo
  const textoLimpo = p.texto.trim()

  let texto: { contornos: Ponto[][]; alturaLetra: number } | null = null
  let faixa = 0
  if (textoLimpo && fonte) {
    const t = contornosTexto(fonte, textoLimpo, p.largura * LETRA_PROPORCAO, p.largura - 2 * margem)
    faixa = 2 * t.alturaLetra
    const baseX = p.largura / 2
    const baseY = 0.6 * t.alturaLetra
    texto = { alturaLetra: t.alturaLetra, contornos: t.contornos.map((c) => c.map(([x, y]) => [x + baseX, y + baseY] as Ponto)) }
  }
  const altura = p.largura + faixa

  const poligonos = poligonosQR(matriz, modulo, 0, altura)
  if (texto) poligonos.push(...texto.contornos)

  const lixo: (Manifold | CrossSection)[] = []
  const guardar = <T extends Manifold | CrossSection>(o: T) => (lixo.push(o), o)
  try {
    const base = guardar(wasm.Manifold.cube([p.largura, altura, p.espessura]))
    const secao = guardar(new wasm.CrossSection(poligonos))
    const relevoNaOrigem = guardar(secao.extrude(p.relevo))
    const relevo = guardar(relevoNaOrigem.translate([0, 0, p.espessura]))
    const peca = guardar(base.add(relevo))
    if (peca.status() !== 'NoError') throw new Error(`Falha na geometria: ${peca.status()}`)

    return {
      malha: paraMalha(peca),
      volume: peca.volume(),
      partes: {
        base: { malha: paraMalha(base), volume: base.volume() },
        qr: { malha: paraMalha(relevo), volume: relevo.volume() },
      },
      medidas: { largura: p.largura, altura, espessuraTotal: p.espessura + p.relevo },
      modulo,
      alturaLetra: texto?.alturaLetra ?? null,
    }
  } finally {
    lixo.forEach((o) => o.delete())
  }
}

/** Polígonos dos módulos escuros, com a folga diagonal. `x0` é a borda esquerda e `yTopo` a de cima do QR. */
export function poligonosQR(matriz: MatrizQR, modulo: number, x0: number, yTopo: number): Ponto[][] {
  const e = FOLGA_DIAGONAL
  return retangulosQR(matriz, modulo, yTopo).map(([a, b, c, d]) => [
    [x0 + a - e, b - e],
    [x0 + c + e, b - e],
    [x0 + c + e, d + e],
    [x0 + a - e, d + e],
  ])
}

export function paraMalha(m: Manifold): Malha {
  const mesh = m.getMesh()
  const vertices = new Float32Array(mesh.numVert * 3)
  for (let i = 0; i < mesh.numVert; i++) {
    vertices.set(mesh.vertProperties.subarray(i * mesh.numProp, i * mesh.numProp + 3), i * 3)
  }
  return { vertices, triangulos: new Uint32Array(mesh.triVerts) }
}
