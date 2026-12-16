import type { ManifoldToplevel } from 'manifold-3d'
import type { Font } from 'opentype.js'
import type { MatrizQR } from '../qr/matriz.ts'
import { arranjar } from './arranjo.ts'
import { CONFIG_PADRAO, dimensoes, raioExternoArgola, type ConfigPlaca, type Formato } from './editor.ts'
import type { Mesa } from './layout.ts'
import type { Malha } from './placa.ts'
import { gerarPlacaEditor, type IconeContornos, type ParteCor, type PlacaEditor } from './placaEditor.ts'

export const MAX_NOMES = 50
/** Margem do texto até a borda do chaveiro, em mm. */
export const MARGEM_TEXTO = 3

export const CHAVEIRO_PADRAO: ConfigPlaca = {
  ...CONFIG_PADRAO,
  formato: { tipo: 'retangulo', largura: 55, altura: 20, raio: 4 },
  espessura: 3,
  relevo: 0.8,
  titulo: { ativo: true, texto: 'Seu nome', x: 0, y: 0, altura: 9, cor: 1 },
  subtitulo: { ...CONFIG_PADRAO.subtitulo, ativo: false },
  qr: { ...CONFIG_PADRAO.qr, ativo: false, tamanho: 18 },
  icone: { ...CONFIG_PADRAO.icone, ativo: false, largura: 10 },
  furo: { ...CONFIG_PADRAO.furo, ativo: false },
  suporte: { ativo: false },
  nfc: { ...CONFIG_PADRAO.nfc, ativo: false },
  argola: { ativo: true, diametro: 5, lado: 'esquerda' },
}

/** Largura útil para o texto: a parte larga da peça, menos a margem dos dois lados. */
export function larguraTexto(f: Formato): number {
  const { largura } = dimensoes(f)
  // No círculo e na gota, as laterais curvam: usa 80% da largura.
  const util = f.tipo === 'circulo' || f.tipo === 'gota' ? largura * 0.8 : largura
  return Math.max(util - 2 * MARGEM_TEXTO, 1)
}

/** Na gota, o raio da ponta acompanha a argola, para a parede ficar igual em volta do furo. */
export function ajustarChaveiro(c: ConfigPlaca): ConfigPlaca {
  const formato = c.formato.tipo === 'gota' ? { ...c.formato, raio: raioExternoArgola(c.argola.diametro) } : c.formato
  return { ...c, formato, titulo: { ...c.titulo, larguraMax: larguraTexto(formato) } }
}

/** Nomes da lista, um por linha, sem linhas vazias. */
export function lerNomes(texto: string): string[] {
  return texto
    .split(/\r?\n/)
    .map((n) => n.trim())
    .filter(Boolean)
}

export type Chaveiro = { nome: string; partes: ParteCor[]; volume: number; alturaLetra: number | null }

export type LoteChaveiros = {
  chaveiros: Chaveiro[]
  /** Quantos cabem na mesa, na ordem da lista. */
  cabem: number
  /** Do primeiro chaveiro, para avisos e semáforo. */
  modelo: PlacaEditor
}

function moverMalha({ vertices, triangulos }: Malha, dx: number, dy: number): Malha {
  const v = new Float32Array(vertices)
  for (let i = 0; i < v.length; i += 3) {
    v[i] += dx
    v[i + 1] += dy
  }
  return { vertices: v, triangulos }
}

/** Gera um chaveiro por nome e distribui todos na mesa com espaço de 5 mm. */
export function gerarChaveiros(
  wasm: ManifoldToplevel,
  config: ConfigPlaca,
  nomes: string[],
  matriz: MatrizQR | null,
  fonte: Font | null,
  icone: IconeContornos | null,
  mesa: Mesa,
): LoteChaveiros {
  const lista = nomes.length ? nomes : [config.titulo.texto]
  if (lista.length > MAX_NOMES) throw new Error(`A lista tem ${lista.length} nomes. O limite é ${MAX_NOMES}; divida em mais de um projeto.`)
  const base = ajustarChaveiro(config)

  const pecas = lista.map((nome) => gerarPlacaEditor(wasm, { ...base, titulo: { ...base.titulo, texto: nome } }, matriz, fonte, icone))
  const { posicoes, cabem } = arranjar(
    pecas.map((p) => p.medidas),
    mesa,
  )
  const chaveiros = pecas.map((p, i) => ({
    nome: lista[i],
    partes: p.partes.map((parte) => ({ ...parte, malha: moverMalha(parte.malha, posicoes[i][0], posicoes[i][1]) })),
    volume: p.volume,
    alturaLetra: p.alturasTexto.titulo ?? null,
  }))
  return { chaveiros, cabem, modelo: pecas[0] }
}
