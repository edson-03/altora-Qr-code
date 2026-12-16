import type { ConfigProjeto } from '../dados/projetos.ts'
import { ajustarChaveiro } from '../geometria/chaveiros.ts'
import { centroArgola, circulosGota, dimensoes, raioExternoArgola, PAREDE_ARGOLA, type ConfigPlaca } from '../geometria/editor.ts'
import { configDe } from './modelos.ts'
import { parametrosDe } from './usePecaGerada.ts'

export type Contorno = {
  /** Corpo da peça, centrado na origem. */
  largura: number
  altura: number
  /** Quanto a argola passa do corpo. */
  sobra: { esquerda: number; topo: number }
  /** Caminho SVG com os furos. O SVG tem Y para baixo; as medidas da peça têm Y para cima. */
  caminho: string
}

const circulo = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0a${r} ${r} 0 0 1 ${-2 * r} 0z`
/** Sentido contrário ao do corpo, para abrir um furo. */
const furo = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 0 0 ${2 * r} 0a${r} ${r} 0 0 0 ${-2 * r} 0z`
const retangulo = (w: number, h: number, r: number) =>
  `M${-w / 2 + r} ${-h / 2}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`

function caminhoPlaca(c: ConfigPlaca, largura: number, altura: number): string {
  const f = c.formato
  let d: string
  if (f.tipo === 'circulo') d = circulo(0, 0, largura / 2)
  else if (f.tipo === 'gota') {
    const { R, yGrande, r, yPonta } = circulosGota(f)
    const seno = Math.min(1, (R - r) / Math.max(yPonta - yGrande, 0.1))
    const cos = Math.sqrt(1 - seno * seno)
    const [yg, yp] = [-yGrande - R * seno, -yPonta - r * seno]
    d = `M${-R * cos} ${yg}L${-r * cos} ${yp}A${r} ${r} 0 0 1 ${r * cos} ${yp}L${R * cos} ${yg}A${R} ${R} 0 1 1 ${-R * cos} ${yg}z`
  } else d = retangulo(largura, altura, Math.max(0, Math.min(f.raio || 0, largura / 2, altura / 2)))
  if (c.argola.ativo) {
    const [x, y] = centroArgola(f, c.argola)
    if (f.tipo !== 'gota') d += circulo(x, -y, raioExternoArgola(c.argola.diametro))
    d += furo(x, -y, c.argola.diametro / 2)
  }
  if (c.furo.ativo) d += furo(c.furo.x, -c.furo.y, c.furo.diametro / 2)
  return d
}

/** Configuração com os ajustes que a geometria faz nos chaveiros. */
export const configAjustada = (d: ConfigProjeto): ConfigPlaca | null => {
  const c = configDe(d)
  return c && d.tipo === 'chaveiro' ? ajustarChaveiro(c) : c
}

/** Altura da letra da plaquinha, em relação à largura. A faixa do texto tem o dobro. */
export const LETRA_PLAQUINHA = 0.12

export function contornoDe(d: ConfigProjeto): Contorno {
  const c = configAjustada(d)
  if (!c) {
    const p = parametrosDe(d as Extract<ConfigProjeto, { tipo: 'plaquinha' }>)
    const largura = p.largura || 1
    const altura = largura * (p.texto.trim() ? 1 + 2 * LETRA_PLAQUINHA : 1)
    return { largura, altura, sobra: { esquerda: 0, topo: 0 }, caminho: retangulo(largura, altura, 0) }
  }
  const m = dimensoes(c.formato)
  const [largura, altura] = [m.largura || 1, m.altura || 1]
  const aba = c.argola.ativo && c.formato.tipo !== 'gota' ? c.argola.diametro + PAREDE_ARGOLA : 0
  return {
    largura,
    altura,
    sobra: { esquerda: c.argola.lado === 'esquerda' ? aba : 0, topo: c.argola.lado === 'topo' ? aba : 0 },
    caminho: caminhoPlaca(c, largura, altura),
  }
}
