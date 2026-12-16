import type {
  Mensagem,
  PedidoChaveiros,
  PedidoEditor,
  PedidoPlaca,
  RespostaChaveiros,
  RespostaEditor,
  RespostaPlaca,
} from './worker.ts'

type Resposta = RespostaPlaca | RespostaEditor | RespostaChaveiros
type SemId<T> = T extends unknown ? Omit<T, 'id'> : never

let worker: Worker | null = null
let proximoId = 0
const pendentes = new Map<number, (r: Resposta) => void>()

/** Envia um pedido ao Web Worker. Cada pedido recebe a sua própria resposta. */
function enviar(mensagem: SemId<Mensagem>): Promise<Resposta> {
  // Navegador muito antigo (ou ambiente de teste) sem Web Worker.
  if (typeof Worker === 'undefined') {
    return Promise.resolve({ ok: false, erro: 'Este navegador não consegue gerar a peça. Use uma versão atual do Chrome, Edge, Firefox ou Safari.' })
  }
  if (!worker) {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent<{ id: number; resposta: Resposta }>) => {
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
    worker!.postMessage({ ...mensagem, id })
  })
}

export const gerarPlacaNoWorker = (pedido: PedidoPlaca) =>
  enviar({ tipo: 'plaquinha', pedido }) as Promise<RespostaPlaca>

export const gerarPlacaEditorNoWorker = (pedido: PedidoEditor) =>
  enviar({ tipo: 'editor', pedido }) as Promise<RespostaEditor>

export const gerarChaveirosNoWorker = (pedido: PedidoChaveiros) =>
  enviar({ tipo: 'chaveiros', pedido }) as Promise<RespostaChaveiros>
