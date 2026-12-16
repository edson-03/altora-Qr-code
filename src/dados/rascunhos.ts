import { completarDados, type Edicao } from '../pecas/edicao.ts'

const CHAVE = 'gerador-qr-3d:rascunhos'
/** Os mais antigos saem quando passa deste total. */
export const MAX_RASCUNHOS = 5

/** Peças começadas e não guardadas, da mais recente para a mais antiga. Ficam só neste navegador. */
export function lerRascunhos(): Edicao[] {
  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE) ?? '[]') as Edicao[]
    if (!Array.isArray(lista)) return []
    return lista.filter((r) => r?.id && r.dados?.config && r.pedido).map((r) => ({ ...r, dados: completarDados(r.dados) }))
  } catch {
    return [] // valor corrompido: ignora
  }
}

const gravar = (lista: Edicao[]) => localStorage.setItem(CHAVE, JSON.stringify(lista.slice(0, MAX_RASCUNHOS)))

/** Guarda o rascunho no topo da lista. Devolve false se o navegador não deixar gravar. */
export function salvarRascunho(e: Edicao): boolean {
  try {
    gravar([e, ...lerRascunhos().filter((r) => r.id !== e.id)])
    return true
  } catch {
    return false
  }
}

export function apagarRascunho(id: string): void {
  gravar(lerRascunhos().filter((r) => r.id !== id))
}
