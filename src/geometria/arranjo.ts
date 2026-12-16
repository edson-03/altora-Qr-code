import type { Mesa } from './layout.ts'

export const ESPACO_ENTRE_PECAS = 5

export type Arranjo = {
  /** Canto inferior esquerdo de cada peça, em mm, na mesma ordem dos tamanhos. */
  posicoes: [number, number][]
  /** Quantas peças cabem inteiras na mesa (as primeiras da lista). */
  cabem: number
}

/** Distribui as peças em linhas, da esquerda para a direita, com espaço fixo entre as caixas. */
export function arranjar(tamanhos: { largura: number; altura: number }[], mesa: Mesa, espaco = ESPACO_ENTRE_PECAS): Arranjo {
  const posicoes: [number, number][] = []
  let x = 0
  let y = 0
  let alturaLinha = 0
  let cabem = 0
  let saiu = false
  for (const { largura, altura } of tamanhos) {
    if (x > 0 && x + largura > mesa.largura) {
      x = 0
      y += alturaLinha + espaco
      alturaLinha = 0
    }
    posicoes.push([x, y])
    if (!saiu && x + largura <= mesa.largura && y + altura <= mesa.profundidade) cabem++
    else saiu = true
    x += largura + espaco
    alturaLinha = Math.max(alturaLinha, altura)
  }
  return { posicoes, cabem }
}
