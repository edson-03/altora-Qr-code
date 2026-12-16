import Module, { type ManifoldToplevel } from 'manifold-3d'
import wasmUrl from 'manifold-3d/manifold.wasm?url'
import fonteUrl from '@fontsource/roboto/files/roboto-latin-700-normal.woff?url'
import { parse, type Font } from 'opentype.js'
import type { MatrizQR } from '../qr/matriz.ts'
import type { ParametrosPlaca } from './medidas.ts'
import { gerarPlaca, type Placa } from './placa.ts'

export type PedidoPlaca = { matriz: MatrizQR; parametros: ParametrosPlaca }
export type RespostaPlaca = { ok: true; placa: Placa } | { ok: false; erro: string }

let wasm: Promise<ManifoldToplevel> | null = null
let fonte: Promise<Font> | null = null

const carregarWasm = () =>
  (wasm ??= Module({ locateFile: () => wasmUrl }).then((m) => {
    m.setup()
    return m
  }))
const carregarFonte = () => (fonte ??= fetch(fonteUrl).then(async (r) => parse(await r.arrayBuffer())))

self.onmessage = async ({ data }: MessageEvent<{ id: number; pedido: PedidoPlaca }>) => {
  const { id, pedido } = data
  try {
    const precisaFonte = pedido.parametros.texto.trim() !== ''
    const [m, f] = await Promise.all([carregarWasm(), precisaFonte ? carregarFonte() : null])
    const placa = gerarPlaca(m, pedido.matriz, pedido.parametros, f)
    const buffers = [placa.malha, placa.partes.base.malha, placa.partes.qr.malha].flatMap((x) => [
      x.vertices.buffer,
      x.triangulos.buffer,
    ])
    const resposta: RespostaPlaca = { ok: true, placa }
    self.postMessage({ id, resposta }, { transfer: buffers })
  } catch (e) {
    const resposta: RespostaPlaca = { ok: false, erro: e instanceof Error ? e.message : String(e) }
    self.postMessage({ id, resposta })
  }
}
