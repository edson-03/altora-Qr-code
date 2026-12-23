import type { MatrizQR } from '../qr/matriz.ts'
import { baixarArquivo } from './baixar.ts'

export type FormatoImagem = 'png' | 'jpg' | 'svg'

/** Lado aproximado, em pixels, do PNG e do JPG. */
const LADO_ALVO = 1000

/** Caminho SVG dos módulos escuros, em unidades de módulo. */
export function caminhoQR(matriz: MatrizQR): string {
  let caminho = ''
  matriz.modulos.forEach((linha, y) =>
    linha.forEach((escuro, x) => {
      if (escuro) caminho += `M${x} ${y}h1v1h-1z`
    }),
  )
  return caminho
}

/** SVG preto sobre branco, com a margem que já vem na matriz. */
export function svgQR(matriz: MatrizQR): string {
  const { lado } = matriz
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lado} ${lado}" width="${lado * 10}" height="${lado * 10}" shape-rendering="crispEdges">` +
    `<rect width="${lado}" height="${lado}" fill="#fff"/><path d="${caminhoQR(matriz)}" fill="#000"/></svg>`
  )
}

/** Pixels RGBA com módulos de tamanho inteiro (sem borrar), em torno de 1000 px de lado. */
export function pixelsQR(matriz: MatrizQR): { dados: Uint8ClampedArray<ArrayBuffer>; lado: number } {
  const escala = Math.max(1, Math.round(LADO_ALVO / matriz.lado))
  const lado = matriz.lado * escala
  const dados = new Uint8ClampedArray(lado * lado * 4)
  for (let y = 0; y < lado; y++) {
    const linha = matriz.modulos[Math.floor(y / escala)]
    for (let x = 0; x < lado; x++) {
      const cor = linha[Math.floor(x / escala)] ? 0 : 255
      const i = (y * lado + x) * 4
      dados[i] = dados[i + 1] = dados[i + 2] = cor
      dados[i + 3] = 255
    }
  }
  return { dados, lado }
}

/** Baixa o QR como imagem. `nome` vai sem extensão. */
export async function baixarImagemQR(matriz: MatrizQR, formato: FormatoImagem, nome: string): Promise<void> {
  if (formato === 'svg') return baixarArquivo(svgQR(matriz), `${nome}.svg`, 'image/svg+xml')
  const { dados, lado } = pixelsQR(matriz)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = lado
  canvas.getContext('2d')!.putImageData(new ImageData(dados, lado, lado), 0, 0)
  const tipo = formato === 'png' ? 'image/png' : 'image/jpeg'
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, tipo, 0.95))
  if (!blob) throw new Error('O navegador não conseguiu criar a imagem.')
  baixarArquivo(blob, `${nome}.${formato}`, tipo)
}
