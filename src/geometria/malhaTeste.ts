import type { Malha } from './placa.ts'

/** Cada aresta precisa aparecer em exatamente 2 triângulos, uma vez em cada sentido. */
export function malhaFechada({ vertices, triangulos }: Malha): boolean {
  const chave = (i: number) => `${vertices[i * 3]},${vertices[i * 3 + 1]},${vertices[i * 3 + 2]}`
  const arestas = new Map<string, number>()
  for (let t = 0; t < triangulos.length; t += 3) {
    for (let k = 0; k < 3; k++) {
      const a = chave(triangulos[t + k])
      const b = chave(triangulos[t + ((k + 1) % 3)])
      arestas.set(`${a}|${b}`, (arestas.get(`${a}|${b}`) ?? 0) + 1)
    }
  }
  for (const [aresta, n] of arestas) {
    const [a, b] = aresta.split('|')
    if (n !== 1 || arestas.get(`${b}|${a}`) !== 1) return false
  }
  return true
}

export function caixa({ vertices }: Malha) {
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < vertices.length; i++) {
    min[i % 3] = Math.min(min[i % 3], vertices[i])
    max[i % 3] = Math.max(max[i % 3], vertices[i])
  }
  return { min, max }
}
