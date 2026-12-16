import QRCode from 'qrcode'

export const MARGEM = 4

export type Correcao = 'M' | 'H'

/** Matriz do QR já com a margem. modulos[linha][coluna] = true é módulo escuro. */
export type MatrizQR = {
  lado: number
  modulos: boolean[][]
}

export function gerarMatriz(texto: string, correcao: Correcao = 'M'): MatrizQR {
  const { modules } = QRCode.create(texto, { errorCorrectionLevel: correcao })
  const lado = modules.size + MARGEM * 2
  const modulos = Array.from({ length: lado }, (_, linha) =>
    Array.from({ length: lado }, (_, coluna) => {
      const l = linha - MARGEM
      const c = coluna - MARGEM
      return l >= 0 && c >= 0 && l < modules.size && c < modules.size && Boolean(modules.get(l, c))
    }),
  )
  return { lado, modulos }
}
