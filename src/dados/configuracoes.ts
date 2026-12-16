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

const CHAVE_PRECO = 'gerador-qr-3d:preco-kg'
/** Valor de exemplo, até o usuário informar o seu. */
export const PRECO_KG_PADRAO = 120

/** Preço do filamento em R$ por kg, salvo neste navegador. */
export function lerPrecoKg(): number {
  const v = Number(localStorage.getItem(CHAVE_PRECO))
  return Number.isFinite(v) && v > 0 ? v : PRECO_KG_PADRAO
}

export function salvarPrecoKg(preco: number): void {
  localStorage.setItem(CHAVE_PRECO, String(preco))
}
