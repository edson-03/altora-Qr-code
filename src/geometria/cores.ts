/** Densidade do PLA em g/cm³. */
export const DENSIDADE_PLA = 1.24

/** Peso em gramas de uma peça maciça de PLA, com volume em mm³. */
export const pesoPLA = (volumeMm3: number) => (volumeMm3 / 1000) * DENSIDADE_PLA

/** Luminância relativa da WCAG para uma cor "#rrggbb". */
export function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Razão de contraste da WCAG, de 1 a 21. */
export function contraste(a: string, b: string): number {
  const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (claro + 0.05) / (escuro + 0.05)
}

export const CONTRASTE_MINIMO = 3

export function avisosDeCor(corBase: string, corQR: string): string[] {
  const avisos: string[] = []
  const razao = contraste(corBase, corQR)
  if (razao < CONTRASTE_MINIMO) {
    avisos.push(
      `Contraste baixo (${razao.toFixed(1).replace('.', ',')}:1). O celular pode não ler. Use cores mais diferentes, como branco e preto.`,
    )
  }
  if (luminancia(corQR) > luminancia(corBase)) {
    avisos.push('O QR está mais claro que o fundo. Muitos leitores falham assim. Troque as cores entre a base e o QR.')
  }
  return avisos
}
