import type { Venda } from '../dados/projetos.ts'

/** Material + outros custos + ganho. O peso supõe peça maciça, então o material tende a sair um pouco acima do real. */
export function calcularPreco(gramas: number, v: Venda) {
  const material = (gramas / 1000) * v.precoKg
  const custo = material + v.outros
  const ganho = custo * (v.ganho / 100)
  return { material, custo, ganho, total: custo + ganho }
}

export const reais = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
