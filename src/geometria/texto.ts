import type { Font } from 'opentype.js'

export type Ponto = [number, number]

export type TextoPlano = {
  contornos: Ponto[][]
  /** Altura das maiúsculas em mm. */
  alturaLetra: number
}

const PASSOS_CURVA = 8

/**
 * Contornos do texto em mm, com Y para cima, centralizado em X = 0 e com a linha de base em Y = 0.
 * A letra tem `alturaLetra` mm e é reduzida se o texto passar de `larguraMax`.
 */
export function contornosTexto(fonte: Font, texto: string, alturaLetra: number, larguraMax: number): TextoPlano {
  const capHeight = (fonte.tables.os2?.sCapHeight as number | undefined) ?? fonte.unitsPerEm * 0.7
  let tamanho = (alturaLetra * fonte.unitsPerEm) / capHeight
  const largura = fonte.getAdvanceWidth(texto, tamanho)
  if (largura > larguraMax) tamanho *= larguraMax / largura
  const larguraFinal = fonte.getAdvanceWidth(texto, tamanho)

  const contornos: Ponto[][] = []
  let atual: Ponto[] = []
  let x0 = 0
  let y0 = 0
  const fechar = () => {
    if (atual.length >= 3) contornos.push(atual)
    atual = []
  }
  // getPath usa Y para baixo; invertemos o Y ao ler cada ponto.
  for (const cmd of fonte.getPath(texto, -larguraFinal / 2, 0, tamanho).commands) {
    if (cmd.type === 'M') {
      fechar()
      atual.push([cmd.x, -cmd.y])
      ;[x0, y0] = [cmd.x, cmd.y]
    } else if (cmd.type === 'L') {
      atual.push([cmd.x, -cmd.y])
      ;[x0, y0] = [cmd.x, cmd.y]
    } else if (cmd.type === 'Q') {
      for (let i = 1; i <= PASSOS_CURVA; i++) {
        const t = i / PASSOS_CURVA
        const u = 1 - t
        const x = u * u * x0 + 2 * u * t * cmd.x1 + t * t * cmd.x
        const y = u * u * y0 + 2 * u * t * cmd.y1 + t * t * cmd.y
        atual.push([x, -y])
      }
      ;[x0, y0] = [cmd.x, cmd.y]
    } else if (cmd.type === 'C') {
      for (let i = 1; i <= PASSOS_CURVA; i++) {
        const t = i / PASSOS_CURVA
        const u = 1 - t
        const x = u * u * u * x0 + 3 * u * u * t * cmd.x1 + 3 * u * t * t * cmd.x2 + t * t * t * cmd.x
        const y = u * u * u * y0 + 3 * u * u * t * cmd.y1 + 3 * u * t * t * cmd.y2 + t * t * t * cmd.y
        atual.push([x, -y])
      }
      ;[x0, y0] = [cmd.x, cmd.y]
    } else if (cmd.type === 'Z') {
      fechar()
    }
  }
  fechar()

  // O manifold-3d preenche contornos no sentido anti-horário. Se a fonte vier no outro sentido, invertemos.
  const areaTotal = contornos.reduce((s, c) => s + areaComSinal(c), 0)
  if (areaTotal < 0) contornos.forEach((c) => c.reverse())

  return { contornos, alturaLetra: (tamanho * capHeight) / fonte.unitsPerEm }
}

export function areaComSinal(c: Ponto[]): number {
  let a = 0
  for (let i = 0; i < c.length; i++) {
    const [x1, y1] = c[i]
    const [x2, y2] = c[(i + 1) % c.length]
    a += x1 * y2 - x2 * y1
  }
  return a / 2
}
