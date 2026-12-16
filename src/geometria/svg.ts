import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { caixaDe } from './layout.ts'
import { areaComSinal, type Ponto } from './texto.ts'

export type IconeLido = {
  /** Contornos com Y para cima e canto inferior esquerdo em (0, 0). Externos anti-horários, furos horários. */
  contornos: Ponto[][]
  largura: number
  altura: number
  avisos: string[]
}

const DIVISOES_CURVA = 12

/**
 * Lê um SVG e devolve os contornos preenchidos. Roda na tela (precisa de DOMParser), não no worker.
 * Linhas só com contorno (stroke) são ignoradas, com aviso.
 */
export function lerIconeSVG(texto: string): IconeLido | { erro: string } {
  let paths
  try {
    paths = new SVGLoader().parse(texto).paths
  } catch {
    return { erro: 'Não consegui ler o arquivo SVG. Confira se é um SVG válido.' }
  }

  const contornos: Ponto[][] = []
  let soContorno = 0
  for (const path of paths) {
    const fill = (path.userData?.style as { fill?: string } | undefined)?.fill
    if (fill === 'none' || fill === 'transparent') {
      soContorno++
      continue
    }
    for (const forma of SVGLoader.createShapes(path)) {
      const { shape, holes } = forma.extractPoints(DIVISOES_CURVA)
      // O SVG tem Y para baixo; invertemos o Y.
      const externo = shape.map((p) => [p.x, -p.y] as Ponto)
      if (areaComSinal(externo) < 0) externo.reverse()
      if (externo.length >= 3) contornos.push(externo)
      for (const furo of holes) {
        const f = furo.map((p) => [p.x, -p.y] as Ponto)
        if (areaComSinal(f) > 0) f.reverse()
        if (f.length >= 3) contornos.push(f)
      }
    }
  }

  if (!contornos.length) {
    return {
      erro: soContorno
        ? 'O SVG só tem linhas de contorno, sem preenchimento. Converta os contornos em preenchimento no seu editor de imagem.'
        : 'O SVG não tem nenhuma forma preenchida.',
    }
  }

  const [x0, y0, x1, y1] = caixaDe(contornos)!
  const avisos = soContorno ? [`${soContorno} linha(s) só de contorno foram ignoradas. Só as áreas preenchidas entram.`] : []
  return {
    contornos: contornos.map((c) => c.map(([x, y]) => [x - x0, y - y0] as Ponto)),
    largura: x1 - x0,
    altura: y1 - y0,
    avisos,
  }
}
