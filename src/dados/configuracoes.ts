import type { Mesa } from '../geometria/layout.ts'

const CHAVE = 'gerador-qr-3d:mesa'
export const MESA_PADRAO: Mesa = { largura: 220, profundidade: 220 }
export const LIMITE_MESA = { min: 50, max: 1000 }

const valida = (n: unknown): n is number => typeof n === 'number' && n >= LIMITE_MESA.min && n <= LIMITE_MESA.max

/** Tamanho da mesa salvo neste navegador. */
export function lerMesa(): Mesa {
  try {
    const m = JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as Partial<Mesa> | null
    if (m && valida(m.largura) && valida(m.profundidade)) return { largura: m.largura, profundidade: m.profundidade }
  } catch {
    // valor corrompido: usa o padrão
  }
  return MESA_PADRAO
}

export function salvarMesa(mesa: Mesa): void {
  localStorage.setItem(CHAVE, JSON.stringify(mesa))
}
