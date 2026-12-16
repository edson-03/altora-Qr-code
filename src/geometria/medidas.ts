import type { MatrizQR } from '../qr/matriz.ts'

export type ParametrosPlaca = {
  largura: number
  espessura: number
  relevo: number
  texto: string
}

export const PADRAO: ParametrosPlaca = { largura: 40, espessura: 1, relevo: 0.6, texto: '' }

export const LIMITES = {
  largura: { min: 15, max: 200, rotulo: 'Largura' },
  espessura: { min: 0.6, max: 5, rotulo: 'Espessura da base' },
  relevo: { min: 0.2, max: 3, rotulo: 'Relevo' },
} as const

/** Converte "1,5", "1.5" ou "-2" em número. Devolve NaN se não for número. */
export function lerNumero(texto: string): number {
  const t = texto.trim().replace(',', '.')
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN
}

const mm = (n: number) => String(n).replace('.', ',')

export function validarParametros(p: ParametrosPlaca): string[] {
  const erros: string[] = []
  for (const chave of ['largura', 'espessura', 'relevo'] as const) {
    const { min, max, rotulo } = LIMITES[chave]
    const v = p[chave]
    if (!Number.isFinite(v)) erros.push(`${rotulo}: digite um número, por exemplo ${mm(PADRAO[chave])}.`)
    else if (v < min || v > max) erros.push(`${rotulo}: use um valor de ${mm(min)} a ${mm(max)} mm.`)
  }
  return erros
}

/** Tamanho do módulo em mm: largura dividida pelo total de módulos, incluindo a margem. */
export const tamanhoModulo = (largura: number, lado: number) => largura / lado

export type Semaforo = 'verde' | 'amarelo' | 'vermelho'

export function semaforo(modulo: number): Semaforo {
  if (modulo >= 0.9) return 'verde'
  if (modulo >= 0.7) return 'amarelo'
  return 'vermelho'
}

/** Retângulo em mm: [x0, y0, x1, y1]. */
export type Retangulo = [number, number, number, number]

/**
 * Converte os módulos escuros em retângulos, juntando vizinhos da mesma linha.
 * A linha 0 fica no alto (Y maior) e a coluna 0 à esquerda, para o QR não sair espelhado.
 * `yTopo` é o Y da borda de cima do QR.
 */
export function retangulosQR(matriz: MatrizQR, modulo: number, yTopo: number): Retangulo[] {
  const rets: Retangulo[] = []
  matriz.modulos.forEach((linha, l) => {
    let inicio = -1
    for (let c = 0; c <= linha.length; c++) {
      const escuro = c < linha.length && linha[c]
      if (escuro && inicio < 0) inicio = c
      if (!escuro && inicio >= 0) {
        rets.push([inicio * modulo, yTopo - (l + 1) * modulo, c * modulo, yTopo - l * modulo])
        inicio = -1
      }
    }
  })
  return rets
}
