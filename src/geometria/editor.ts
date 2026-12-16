/** Configuração da placa do editor. Posições em mm a partir do centro da placa, Y para cima. */

export type TipoFormato = 'retangulo' | 'quadrado' | 'circulo' | 'gota'

export type Formato = {
  tipo: TipoFormato
  /** Largura do retângulo e da gota, lado do quadrado ou diâmetro do círculo. */
  largura: number
  /** Só no retângulo e na gota. */
  altura: number
  /** Raio do canto; na gota, raio da ponta; não vale para o círculo. */
  raio: number
}

/** Índice da cor (0 a 3). A cor 0 é sempre a da base. */
export type IndiceCor = 0 | 1 | 2 | 3

export type ElementoTexto = {
  ativo: boolean
  texto: string
  x: number
  y: number
  altura: number
  cor: IndiceCor
  /** Se definido, a letra diminui para o texto caber nesta largura (mm). */
  larguraMax?: number
}
export type ElementoQR = { ativo: boolean; x: number; y: number; tamanho: number; cor: IndiceCor }
export type ElementoIcone = { ativo: boolean; svg: string; x: number; y: number; largura: number; cor: IndiceCor }
export type Furo = { ativo: boolean; diametro: number; x: number; y: number }
export type Nfc = {
  ativo: boolean
  diametro: number
  folga: number
  espessura: number
  camada: number
  x: number
  y: number
}

/** Argola de chaveiro: aba com furo. Na gota, o furo fica dentro da ponta. */
export type Argola = { ativo: boolean; diametro: number; lado: 'topo' | 'esquerda' }

export type ConfigPlaca = {
  formato: Formato
  espessura: number
  relevo: number
  cores: [string, string, string, string]
  titulo: ElementoTexto
  subtitulo: ElementoTexto
  qr: ElementoQR
  icone: ElementoIcone
  furo: Furo
  suporte: { ativo: boolean }
  nfc: Nfc
  argola: Argola
}

export type NomeElemento = 'titulo' | 'subtitulo' | 'qr' | 'icone' | 'furo'

export const NOMES_ELEMENTOS: Record<NomeElemento, string> = {
  titulo: 'Título',
  subtitulo: 'Frase de baixo',
  qr: 'QR',
  icone: 'Ícone',
  furo: 'Furo',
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
  furo: { ativo: false, diametro: 5, x: 0, y: 48 },
  suporte: { ativo: false },
  nfc: { ativo: false, diametro: 25, folga: 0.6, espessura: 1, camada: 0.2, x: 0, y: 0 },
  argola: { ativo: false, diametro: 5, lado: 'topo' },
}

/** Parede de plástico em volta do furo da argola, em mm. */
export const PAREDE_ARGOLA = 2.5
export const raioExternoArgola = (diametro: number) => diametro / 2 + PAREDE_ARGOLA

/** Centros dos dois círculos da gota (grande embaixo, ponta em cima), com a peça centrada na origem. */
export function circulosGota(f: Formato) {
  const R = f.largura / 2
  return { R, yGrande: -f.altura / 2 + R, r: f.raio, yPonta: f.altura / 2 - f.raio }
}

/** Centro do furo da argola, a partir do centro da peça. */
export function centroArgola(f: Formato, a: Argola): [number, number] {
  if (f.tipo === 'gota') return [0, circulosGota(f).yPonta]
  const { largura, altura } = dimensoes(f)
  return a.lado === 'topo' ? [0, altura / 2 + a.diametro / 2] : [-largura / 2 - a.diametro / 2, 0]
}

/** Medidas da base de mesa. */
export const SUPORTE = { profundidade: 25, altura: 10, rasgo: 6, folga: 0.4, inclinacao: 10, espaco: 5 }
export const comprimentoSuporte = (larguraPlaca: number) => Math.max(30, 0.6 * larguraPlaca)

/** Camadas mínimas de plástico abaixo e acima da cavidade do NFC. */
export const CAMADAS_MINIMAS = 3
/** Parede mínima entre a cavidade e a borda da placa ou o furo, em mm. */
export const PAREDE_MINIMA = 1.5

/** Largura e altura externas da placa. */
export function dimensoes(f: Formato): { largura: number; altura: number } {
  if (f.tipo === 'retangulo' || f.tipo === 'gota') return { largura: f.largura, altura: f.altura }
  return { largura: f.largura, altura: f.largura }
}

/** Ponto dentro do formato (retângulo de cantos arredondados ou círculo), centrado na origem. */
export function dentroDoFormato(f: Formato, x: number, y: number): boolean {
  const { largura, altura } = dimensoes(f)
  if (f.tipo === 'circulo') return x * x + y * y <= (largura / 2) ** 2 + 1e-9
  if (f.tipo === 'gota') return dentroDaGota(f, x, y)
  if (Math.abs(x) > largura / 2 + 1e-9 || Math.abs(y) > altura / 2 + 1e-9) return false
  const dx = Math.max(Math.abs(x) - (largura / 2 - f.raio), 0)
  const dy = Math.max(Math.abs(y) - (altura / 2 - f.raio), 0)
  return dx * dx + dy * dy <= f.raio * f.raio + 1e-9
}

/** Ponto dentro do envoltório dos dois círculos da gota. */
function dentroDaGota(f: Formato, x: number, y: number): boolean {
  const { R, yGrande, r, yPonta } = circulosGota(f)
  const e = 1e-9
  if (x * x + (y - yGrande) ** 2 <= R * R + e || x * x + (y - yPonta) ** 2 <= r * r + e) return true
  // Faixa entre as duas tangentes externas.
  const d = yPonta - yGrande
  const seno = (R - r) / d
  const cosseno = Math.sqrt(Math.max(0, 1 - seno * seno))
  // Como a ponta é menor, as tangentes encostam um pouco abaixo do centro de cada círculo.
  const y1 = yGrande - R * seno
  const y2 = yPonta - r * seno
  if (y < y1 || y > y2) return false
  const t = (y - y1) / (y2 - y1)
  return Math.abs(x) <= R * cosseno + t * (r * cosseno - R * cosseno) + e
}

export type CalculoNfc = {
  diametroCavidade: number
  /** Fundo e topo da cavidade, a partir da mesa. */
  z0: number
  z1: number
  profundidade: number
  /** Espessura mínima da base para caber a cavidade com o teto. */
  baseMinima: number
  /** Pausar depois desta camada (contando a primeira como 1). */
  camadaPausa: number
}

const arred = (n: number) => Math.round(n * 1e6) / 1e6

/** Alturas da cavidade alinhadas às camadas: fundo e teto com CAMADAS_MINIMAS camadas. */
export function calcularNfc(n: Nfc): CalculoNfc {
  const h = n.camada
  const z0 = arred(CAMADAS_MINIMAS * h)
  const profundidade = arred(Math.ceil(n.espessura / h - 1e-9) * h)
  const z1 = arred(z0 + profundidade)
  return {
    diametroCavidade: arred(n.diametro + n.folga),
    z0,
    z1,
    profundidade,
    baseMinima: arred(z1 + CAMADAS_MINIMAS * h),
    camadaPausa: Math.round(z1 / h),
  }
}

const mm = (n: number) => String(n).replace('.', ',')

function faixa(erros: string[], rotulo: string, v: number, min: number, max: number) {
  if (!Number.isFinite(v)) erros.push(`${rotulo}: digite um número.`)
  else if (v < min || v > max) erros.push(`${rotulo}: use um valor de ${mm(min)} a ${mm(max)} mm.`)
}

/** Círculo inteiro dentro do formato, com uma folga a mais no raio. */
function circuloDentro(f: Formato, x: number, y: number, r: number): boolean {
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * 2 * Math.PI
    if (!dentroDoFormato(f, x + r * Math.cos(a), y + r * Math.sin(a))) return false
  }
  return true
}

/** Erros que impedem gerar a peça. */
export function validarConfig(c: ConfigPlaca): string[] {
  const erros: string[] = []
  const f = c.formato
  const nomeLargura = f.tipo === 'circulo' ? 'Diâmetro' : f.tipo === 'quadrado' ? 'Lado' : 'Largura'
  faixa(erros, nomeLargura, f.largura, 15, 300)
  if (f.tipo === 'retangulo' || f.tipo === 'gota') faixa(erros, 'Altura', f.altura, 15, 300)
  if (f.tipo === 'gota') {
    if (f.altura <= f.largura) erros.push('Gota: a altura precisa ser maior que a largura.')
    faixa(erros, 'Raio da ponta', f.raio, 1, Math.floor((f.largura / 2 - 0.5) * 10) / 10)
  } else if (f.tipo !== 'circulo') {
    const { largura, altura } = dimensoes(f)
    const max = Math.min(largura, altura) / 2
    faixa(erros, 'Raio do canto', f.raio, 0, Number.isFinite(max) ? Math.floor(max * 10) / 10 : 0)
  }
  faixa(erros, 'Espessura da base', c.espessura, 0.6, 10)
  faixa(erros, 'Relevo', c.relevo, 0.2, 3)

  const posicao = (rotulo: string, e: { x: number; y: number }) => {
    faixa(erros, `${rotulo}: posição X`, e.x, -300, 300)
    faixa(erros, `${rotulo}: posição Y`, e.y, -300, 300)
  }
  for (const nome of ['titulo', 'subtitulo'] as const) {
    const t = c[nome]
    if (!t.ativo) continue
    faixa(erros, `${NOMES_ELEMENTOS[nome]}: altura da letra`, t.altura, 2, 50)
    posicao(NOMES_ELEMENTOS[nome], t)
  }
  if (c.qr.ativo) {
    faixa(erros, 'QR: tamanho', c.qr.tamanho, 10, 300)
    posicao('QR', c.qr)
  }
  if (c.icone.ativo) {
    faixa(erros, 'Ícone: largura', c.icone.largura, 3, 300)
    posicao('Ícone', c.icone)
  }
  if (c.argola.ativo) faixa(erros, 'Argola: diâmetro do furo', c.argola.diametro, 4, 6)
  if (c.furo.ativo) {
    faixa(erros, 'Furo: diâmetro', c.furo.diametro, 2, 15)
    posicao('Furo', c.furo)
  }
  if (c.nfc.ativo) {
    const n = c.nfc
    faixa(erros, 'NFC: diâmetro do chip', n.diametro, 5, 60)
    faixa(erros, 'NFC: folga no diâmetro', n.folga, 0, 3)
    faixa(erros, 'NFC: espessura do chip', n.espessura, 0.1, 5)
    faixa(erros, 'NFC: altura da camada', n.camada, 0.04, 0.4)
    posicao('NFC', n)
    // A cavidade só é conferida quando todas as medidas são números válidos.
    if (!erros.length) erros.push(...errosCavidade(c))
  }
  return erros
}

/** Situações em que a cavidade do NFC atravessaria a peça. Só chamar com medidas válidas. */
function errosCavidade(c: ConfigPlaca): string[] {
  const erros: string[] = []
  const n = c.nfc
  const calc = calcularNfc(n)
  if (c.espessura < calc.baseMinima - 1e-9) {
    erros.push(
      `NFC: a cavidade precisa de base de pelo menos ${mm(calc.baseMinima)} mm (${CAMADAS_MINIMAS} camadas embaixo, o chip e ${CAMADAS_MINIMAS} camadas em cima). Aumente a espessura da base.`,
    )
  }
  const r = calc.diametroCavidade / 2
  if (!circuloDentro(c.formato, n.x, n.y, r + PAREDE_MINIMA)) {
    erros.push(`NFC: a cavidade fica a menos de ${mm(PAREDE_MINIMA)} mm da borda. Mova o NFC para o centro ou aumente a placa.`)
  }
  if (c.furo.ativo) {
    const distancia = Math.hypot(c.furo.x - n.x, c.furo.y - n.y)
    if (distancia < r + c.furo.diametro / 2 + PAREDE_MINIMA) {
      erros.push(`NFC: o furo encosta na cavidade do chip. Afaste o furo pelo menos ${mm(PAREDE_MINIMA)} mm da cavidade.`)
    }
  }
  return erros
}
