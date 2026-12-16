/** Configuração da placa do editor. Posições em mm a partir do centro da placa, Y para cima. */

export type TipoFormato = 'retangulo' | 'quadrado' | 'circulo'

export type Formato = {
  tipo: TipoFormato
  /** Largura do retângulo, lado do quadrado ou diâmetro do círculo. */
  largura: number
  /** Só no retângulo. */
  altura: number
  /** Raio do canto; não vale para o círculo. */
  raio: number
}

/** Índice da cor (0 a 3). A cor 0 é sempre a da base. */
export type IndiceCor = 0 | 1 | 2 | 3

export type ElementoTexto = { ativo: boolean; texto: string; x: number; y: number; altura: number; cor: IndiceCor }
export type ElementoQR = { ativo: boolean; x: number; y: number; tamanho: number; cor: IndiceCor }
export type ElementoIcone = { ativo: boolean; svg: string; x: number; y: number; largura: number; cor: IndiceCor }

export type ConfigPlaca = {
  formato: Formato
  espessura: number
  relevo: number
  cores: [string, string, string, string]
  titulo: ElementoTexto
  subtitulo: ElementoTexto
  qr: ElementoQR
  icone: ElementoIcone
}

export type NomeElemento = 'titulo' | 'subtitulo' | 'qr' | 'icone'

export const NOMES_ELEMENTOS: Record<NomeElemento, string> = {
  titulo: 'Título',
  subtitulo: 'Subtítulo',
  qr: 'QR',
  icone: 'Ícone',
}

export const CONFIG_PADRAO: ConfigPlaca = {
  formato: { tipo: 'retangulo', largura: 80, altura: 110, raio: 5 },
  espessura: 2,
  relevo: 0.6,
  cores: ['#ffffff', '#000000', '#c62828', '#1565c0'],
  titulo: { ativo: true, texto: 'Bem-vindo', x: 0, y: 42, altura: 7, cor: 1 },
  subtitulo: { ativo: true, texto: 'Aponte a câmera', x: 0, y: -42, altura: 5, cor: 1 },
  qr: { ativo: true, x: 0, y: 0, tamanho: 60, cor: 1 },
  icone: { ativo: false, svg: '', x: 0, y: 0, largura: 15, cor: 2 },
}

/** Largura e altura externas da placa. */
export function dimensoes(f: Formato): { largura: number; altura: number } {
  if (f.tipo === 'retangulo') return { largura: f.largura, altura: f.altura }
  return { largura: f.largura, altura: f.largura }
}

const mm = (n: number) => String(n).replace('.', ',')

function faixa(erros: string[], rotulo: string, v: number, min: number, max: number) {
  if (!Number.isFinite(v)) erros.push(`${rotulo}: digite um número.`)
  else if (v < min || v > max) erros.push(`${rotulo}: use um valor de ${mm(min)} a ${mm(max)} mm.`)
}

/** Erros que impedem gerar a peça. */
export function validarConfig(c: ConfigPlaca): string[] {
  const erros: string[] = []
  const f = c.formato
  const nomeLargura = f.tipo === 'circulo' ? 'Diâmetro' : f.tipo === 'quadrado' ? 'Lado' : 'Largura'
  faixa(erros, nomeLargura, f.largura, 15, 300)
  if (f.tipo === 'retangulo') faixa(erros, 'Altura', f.altura, 15, 300)
  if (f.tipo !== 'circulo') {
    const { largura, altura } = dimensoes(f)
    const max = Math.min(largura, altura) / 2
    faixa(erros, 'Raio do canto', f.raio, 0, Number.isFinite(max) ? Math.floor(max * 10) / 10 : 0)
  }
  faixa(erros, 'Espessura da base', c.espessura, 0.6, 10)
  faixa(erros, 'Relevo', c.relevo, 0.2, 3)

  for (const nome of ['titulo', 'subtitulo'] as const) {
    const t = c[nome]
    if (!t.ativo) continue
    faixa(erros, `${NOMES_ELEMENTOS[nome]}: altura da letra`, t.altura, 2, 50)
    faixa(erros, `${NOMES_ELEMENTOS[nome]}: posição X`, t.x, -300, 300)
    faixa(erros, `${NOMES_ELEMENTOS[nome]}: posição Y`, t.y, -300, 300)
  }
  if (c.qr.ativo) {
    faixa(erros, 'QR: tamanho', c.qr.tamanho, 10, 300)
    faixa(erros, 'QR: posição X', c.qr.x, -300, 300)
    faixa(erros, 'QR: posição Y', c.qr.y, -300, 300)
  }
  if (c.icone.ativo) {
    faixa(erros, 'Ícone: largura', c.icone.largura, 3, 300)
    faixa(erros, 'Ícone: posição X', c.icone.x, -300, 300)
    faixa(erros, 'Ícone: posição Y', c.icone.y, -300, 300)
  }
  return erros
}
