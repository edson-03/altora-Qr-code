import type { PedidoPlaca, RespostaPlaca } from './worker.ts'

let worker: Worker | null = null

/** Gera a plaquinha no Web Worker. Um pedido por vez. */
export function gerarPlacaNoWorker(pedido: PedidoPlaca): Promise<RespostaPlaca> {
  worker ??= new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  const w = worker
  return new Promise((resolve) => {
    w.onmessage = (e: MessageEvent<RespostaPlaca>) => resolve(e.data)
    w.onerror = (e) => resolve({ ok: false, erro: `Erro ao gerar a peça: ${e.message}` })
    w.postMessage(pedido)
  })
}
