import { dimensoes, NOMES_ELEMENTOS, type Formato, type NomeElemento } from './editor.ts'

/** Caixa de um elemento em mm, a partir do centro da placa: [x0, y0, x1, y1]. */
export type Caixa = [number, number, number, number]
export type Caixas = Partial<Record<NomeElemento, Caixa>>
export type Mesa = { largura: number; profundidade: number }

/** Ponto dentro do formato (retângulo de cantos arredondados ou círculo), centrado na origem. */
export function dentroDoFormato(f: Formato, x: number, y: number): boolean {
  const { largura, altura } = dimensoes(f)
  if (f.tipo === 'circulo') return x * x + y * y <= (largura / 2) ** 2 + 1e-9
  if (Math.abs(x) > largura / 2 + 1e-9 || Math.abs(y) > altura / 2 + 1e-9) return false
  const dx = Math.max(Math.abs(x) - (largura / 2 - f.raio), 0)
  const dy = Math.max(Math.abs(y) - (altura / 2 - f.raio), 0)
  return dx * dx + dy * dy <= f.raio * f.raio + 1e-9
}

const sobrepoem = (a: Caixa, b: Caixa) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]

/** Avisos de elementos sobrepostos, fora da placa e peça maior que a mesa. */
export function avisosLayout(formato: Formato, caixas: Caixas, mesa: Mesa): string[] {
  const avisos: string[] = []
  const lista = Object.entries(caixas) as [NomeElemento, Caixa][]

  for (let i = 0; i < lista.length; i++) {
    for (let k = i + 1; k < lista.length; k++) {
      if (sobrepoem(lista[i][1], lista[k][1])) {
        avisos.push(
          `${NOMES_ELEMENTOS[lista[i][0]]} e ${NOMES_ELEMENTOS[lista[k][0]]} estão se sobrepondo. Mude a posição ou o tamanho de um deles.`,
        )
      }
    }
  }
  for (const [nome, [x0, y0, x1, y1]] of lista) {
    const cantos: [number, number][] = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ]
    if (!cantos.every(([x, y]) => dentroDoFormato(formato, x, y))) {
      avisos.push(`${NOMES_ELEMENTOS[nome]} sai da placa. A parte de fora é cortada. Mova para o centro ou diminua.`)
    }
  }
  const { largura, altura } = dimensoes(formato)
  const cabe = (w: number, h: number) => w <= mesa.largura && h <= mesa.profundidade
  if (!cabe(largura, altura) && !cabe(altura, largura)) {
    avisos.push(
      `A placa (${largura} × ${altura} mm) não cabe na mesa de ${mesa.largura} × ${mesa.profundidade} mm. Diminua a placa ou ajuste a mesa em Configurações.`,
    )
  }
  return avisos
}

/** Caixa que envolve uma lista de contornos. */
export function caixaDe(contornos: [number, number][][]): Caixa | null {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const c of contornos) {
    for (const [x, y] of c) {
      x0 = Math.min(x0, x)
      y0 = Math.min(y0, y)
      x1 = Math.max(x1, x)
      y1 = Math.max(y1, y)
    }
  }
  return Number.isFinite(x0) ? [x0, y0, x1, y1] : null
}
