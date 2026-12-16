import Module, { type ManifoldToplevel } from 'manifold-3d'
import wasmUrl from 'manifold-3d/manifold.wasm?url'
import fonteUrl from '@fontsource/roboto/files/roboto-latin-700-normal.woff?url'
import { parse, type Font } from 'opentype.js'
import type { MatrizQR } from '../qr/matriz.ts'
import type { ConfigPlaca } from './editor.ts'
import type { ParametrosPlaca } from './medidas.ts'
import { gerarPlaca, type Malha, type Placa } from './placa.ts'
import { gerarChaveiros, type LoteChaveiros } from './chaveiros.ts'
import type { Mesa } from './layout.ts'
import { gerarPlacaEditor, type IconeContornos, type PlacaEditor } from './placaEditor.ts'

export type PedidoPlaca = { matriz: MatrizQR; parametros: ParametrosPlaca }
export type RespostaPlaca = { ok: true; placa: Placa } | { ok: false; erro: string }

export type PedidoEditor = { config: ConfigPlaca; matriz: MatrizQR | null; icone: IconeContornos | null }
export type RespostaEditor = { ok: true; placa: PlacaEditor } | { ok: false; erro: string }

export type PedidoChaveiros = PedidoEditor & { nomes: string[]; mesa: Mesa }
export type RespostaChaveiros = { ok: true; lote: LoteChaveiros } | { ok: false; erro: string }

export type Mensagem = { id: number } & (
  | { tipo: 'plaquinha'; pedido: PedidoPlaca }
  | { tipo: 'editor'; pedido: PedidoEditor }
  | { tipo: 'chaveiros'; pedido: PedidoChaveiros }
)

let wasm: Promise<ManifoldToplevel> | null = null
let fonte: Promise<Font> | null = null

const carregarWasm = () =>
  (wasm ??= Module({ locateFile: () => wasmUrl }).then((m) => {
    m.setup()
    return m
  }))
const carregarFonte = () => (fonte ??= fetch(fonteUrl).then(async (r) => parse(await r.arrayBuffer())))

const buffers = (malhas: Malha[]) => malhas.flatMap((x) => [x.vertices.buffer, x.triangulos.buffer])

self.onmessage = async ({ data }: MessageEvent<Mensagem>) => {
  const { id } = data
  try {
    if (data.tipo === 'plaquinha') {
      const { matriz, parametros } = data.pedido
      const [m, f] = await Promise.all([carregarWasm(), parametros.texto.trim() ? carregarFonte() : null])
      const placa = gerarPlaca(m, matriz, parametros, f)
      const resposta: RespostaPlaca = { ok: true, placa }
      self.postMessage({ id, resposta }, { transfer: buffers([placa.malha, placa.partes.base.malha, placa.partes.qr.malha]) })
    } else if (data.tipo === 'chaveiros') {
      const { config, matriz, icone, nomes, mesa } = data.pedido
      const [m, f] = await Promise.all([carregarWasm(), carregarFonte()])
      const lote = gerarChaveiros(m, config, nomes, matriz, f, icone, mesa)
      const resposta: RespostaChaveiros = { ok: true, lote }
      self.postMessage({ id, resposta }, { transfer: buffers(lote.chaveiros.flatMap((c) => c.partes.map((p) => p.malha))) })
    } else {
      const { config, matriz, icone } = data.pedido
      const temTexto = [config.titulo, config.subtitulo].some((t) => t.ativo && t.texto.trim())
      const [m, f] = await Promise.all([carregarWasm(), temTexto ? carregarFonte() : null])
      const placa = gerarPlacaEditor(m, config, matriz, f, icone)
      const resposta: RespostaEditor = { ok: true, placa }
      self.postMessage({ id, resposta }, { transfer: buffers(placa.partes.map((p) => p.malha)) })
    }
  } catch (e) {
    self.postMessage({ id, resposta: { ok: false, erro: e instanceof Error ? e.message : String(e) } })
  }
}
