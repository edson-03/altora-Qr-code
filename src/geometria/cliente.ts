import type { PedidoPlaca, RespostaPlaca } from './worker.ts'

let worker: Worker | null = null
let proximoId = 0
const pendentes = new Map<number, (r: RespostaPlaca) => void>()

/** Gera a plaquinha no Web Worker. Cada pedido recebe a sua própria resposta. */
export function gerarPlacaNoWorker(pedido: PedidoPlaca): Promise<RespostaPlaca> {
  if (!worker) {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent<{ id: number; resposta: RespostaPlaca }>) => {
      pendentes.get(e.data.id)?.(e.data.resposta)
      pendentes.delete(e.data.id)
    }
    worker.onerror = (e) => {
      for (const resolver of pendentes.values()) resolver({ ok: false, erro: `Erro ao gerar a peça: ${e.message}` })
      pendentes.clear()
    }
  }
  const id = proximoId++
  return new Promise((resolve) => {
    pendentes.set(id, resolve)
    worker!.postMessage({ id, pedido })
  })
}
