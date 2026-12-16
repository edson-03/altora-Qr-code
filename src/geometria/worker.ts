import Module, { type ManifoldToplevel } from 'manifold-3d'
import wasmUrl from 'manifold-3d/manifold.wasm?url'
import fonteUrl from '@fontsource/roboto/files/roboto-latin-700-normal.woff?url'
import { parse, type Font } from 'opentype.js'
import { stlBinario } from '../exportar/stl.ts'
import type { MatrizQR } from '../qr/matriz.ts'
import type { ParametrosPlaca } from './medidas.ts'
import { gerarPlaca } from './placa.ts'

export type PedidoPlaca = { matriz: MatrizQR; parametros: ParametrosPlaca }
export type RespostaPlaca =
  | { ok: true; stl: ArrayBuffer; medidas: { largura: number; altura: number; espessuraTotal: number }; alturaLetra: number | null }
  | { ok: false; erro: string }

let wasm: Promise<ManifoldToplevel> | null = null
let fonte: Promise<Font> | null = null

const carregarWasm = () =>
  (wasm ??= Module({ locateFile: () => wasmUrl }).then((m) => {
    m.setup()
    return m
  }))
const carregarFonte = () => (fonte ??= fetch(fonteUrl).then(async (r) => parse(await r.arrayBuffer())))

self.onmessage = async ({ data }: MessageEvent<PedidoPlaca>) => {
  try {
    const precisaFonte = data.parametros.texto.trim() !== ''
    const [m, f] = await Promise.all([carregarWasm(), precisaFonte ? carregarFonte() : null])
    const placa = gerarPlaca(m, data.matriz, data.parametros, f)
    const stl = stlBinario(placa.malha)
    const resposta: RespostaPlaca = { ok: true, stl, medidas: placa.medidas, alturaLetra: placa.alturaLetra }
    self.postMessage(resposta, { transfer: [stl] })
  } catch (e) {
    const resposta: RespostaPlaca = { ok: false, erro: e instanceof Error ? e.message : String(e) }
    self.postMessage(resposta)
  }
}
