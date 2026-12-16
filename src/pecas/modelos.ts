import { PLAQUINHA_PADRAO, type ConfigProjeto, type ConteudoSalvo, type TipoProjeto } from '../dados/projetos.ts'
import { CHAVEIRO_PADRAO } from '../geometria/chaveiros.ts'
import { CONFIG_PADRAO, type ConfigPlaca, type TipoFormato } from '../geometria/editor.ts'
import { tiposQR, valoresIniciais } from '../qr/catalogo.ts'

export type Modelo = { tipoId: string; nome: string; descricao: string; titulo: string; subtitulo: string }

export const MODELOS: Modelo[] = [
  { tipoId: 'link', nome: 'Cardápio', descricao: 'Abre o cardápio no celular do cliente', titulo: 'Cardápio', subtitulo: 'Aponte a câmera' },
  { tipoId: 'pix', nome: 'Pix no balcão', descricao: 'O cliente aponta e paga', titulo: 'Pague com Pix', subtitulo: 'Aponte a câmera' },
  { tipoId: 'wifi', nome: 'Wi-Fi', descricao: 'Conecta sem digitar a senha', titulo: 'Wi-Fi grátis', subtitulo: 'Aponte e conecte' },
  { tipoId: 'google', nome: 'Avaliação no Google', descricao: 'Leva direto para a nota', titulo: 'Avalie a gente', subtitulo: 'Leva 1 minuto' },
  { tipoId: 'instagram', nome: 'Instagram', descricao: 'Abre o seu perfil', titulo: 'Siga a gente', subtitulo: 'No Instagram' },
  { tipoId: 'whatsapp', nome: 'WhatsApp', descricao: 'Começa a conversa', titulo: 'Fale conosco', subtitulo: 'Aponte a câmera' },
]

/** Texto de exemplo para a prévia enquanto o conteúdo não foi preenchido. Nunca vai para o arquivo. */
export const TEXTO_EXEMPLO = 'https://exemplo.com.br/cardapio'

export const conteudoVazio = (tipoId = 'link'): ConteudoSalvo => {
  const tipo = tiposQR.find((t) => t.id === tipoId) ?? tiposQR[0]
  return { tipoId: tipo.id, valores: valoresIniciais(tipo) }
}

export function dadosDoModelo(m: Modelo): ConfigProjeto {
  const placa: ConfigPlaca = {
    ...CONFIG_PADRAO,
    titulo: { ...CONFIG_PADRAO.titulo, texto: m.titulo },
    subtitulo: { ...CONFIG_PADRAO.subtitulo, texto: m.subtitulo },
  }
  return { tipo: 'placa', config: { conteudo: conteudoVazio(m.tipoId), placa } }
}

export function dadosEmBranco(tipo: TipoProjeto): ConfigProjeto {
  const conteudo = conteudoVazio()
  if (tipo === 'plaquinha') return { tipo, config: { conteudo, plaquinha: PLAQUINHA_PADRAO } }
  if (tipo === 'placa') return { tipo, config: { conteudo, placa: CONFIG_PADRAO } }
  return { tipo, config: { conteudo, chaveiro: CHAVEIRO_PADRAO, nomes: '' } }
}

/** Configuração do editor de placas, que os chaveiros também usam. Na plaquinha não existe. */
export const configDe = (d: ConfigProjeto): ConfigPlaca | null =>
  d.tipo === 'placa' ? d.config.placa : d.tipo === 'chaveiro' ? d.config.chaveiro : null

export function comConfig(d: ConfigProjeto, c: ConfigPlaca): ConfigProjeto {
  if (d.tipo === 'placa') return { tipo: d.tipo, config: { ...d.config, placa: c } }
  if (d.tipo === 'chaveiro') return { tipo: d.tipo, config: { ...d.config, chaveiro: c } }
  return d
}

/* ---------- tamanhos prontos ---------- */

export type Tamanho = { nome: string; uso: string; largura: number; altura: number }

export const TAMANHOS: Record<TipoProjeto, Tamanho[]> = {
  placa: [
    { nome: 'Pequena', uso: 'Mesa', largura: 60, altura: 85 },
    { nome: 'Média', uso: 'Balcão', largura: 80, altura: 110 },
    { nome: 'Grande', uso: 'Parede', largura: 100, altura: 140 },
  ],
  plaquinha: [
    { nome: 'Pequena', uso: '3 cm', largura: 30, altura: 30 },
    { nome: 'Média', uso: '4 cm', largura: 40, altura: 40 },
    { nome: 'Grande', uso: '5 cm', largura: 50, altura: 50 },
  ],
  chaveiro: [
    { nome: 'Curto', uso: 'Até 5 letras', largura: 45, altura: 20 },
    { nome: 'Médio', uso: 'Até 9 letras', largura: 55, altura: 20 },
    { nome: 'Longo', uso: 'Nome completo', largura: 70, altura: 20 },
  ],
}

const dec = (n: number) => Math.round(n * 10) / 10

/** Aplica um tamanho pronto e reposiciona os elementos. Textos, cores e extras ficam como estão. */
export function aplicarTamanho(d: ConfigProjeto, indice: number): ConfigProjeto {
  const t = TAMANHOS[d.tipo][indice]
  if (d.tipo === 'plaquinha') {
    const p = d.config.plaquinha
    return { tipo: d.tipo, config: { ...d.config, plaquinha: { ...p, campos: { ...p.campos, largura: String(t.largura) } } } }
  }
  if (d.tipo === 'chaveiro') {
    const c = d.config.chaveiro
    return comConfig(d, { ...c, formato: { ...CHAVEIRO_PADRAO.formato, largura: t.largura, altura: t.altura } })
  }
  const c = d.config.placa
  const p = CONFIG_PADRAO
  const kx = t.largura / p.formato.largura
  const ky = t.altura / p.formato.altura
  return comConfig(d, {
    ...c,
    formato: { ...p.formato, largura: t.largura, altura: t.altura },
    titulo: { ...c.titulo, x: 0, y: dec(p.titulo.y * ky), altura: dec(p.titulo.altura * kx) },
    subtitulo: { ...c.subtitulo, x: 0, y: dec(p.subtitulo.y * ky), altura: dec(p.subtitulo.altura * kx) },
    qr: { ...c.qr, x: 0, y: 0, tamanho: dec(p.qr.tamanho * kx) },
    furo: { ...c.furo, x: 0, y: dec(p.furo.y * ky) },
  })
}

/** Índice do tamanho pronto em uso, ou null se as medidas foram ajustadas à mão. */
export function tamanhoAtual(d: ConfigProjeto): number | null {
  const atual = JSON.stringify(d.config)
  const i = TAMANHOS[d.tipo].findIndex((_, k) => JSON.stringify(aplicarTamanho(d, k).config) === atual)
  return i < 0 ? null : i
}

/** Troca o formato e ajusta medidas e elementos para caberem nele. */
export function aplicarFormato(d: ConfigProjeto, tipo: TipoFormato): ConfigProjeto {
  const c = configDe(d)
  if (!c || c.formato.tipo === tipo) return d
  if (d.tipo === 'chaveiro') {
    if (tipo === 'retangulo') return aplicarTamanho(d, 1)
    const medidas = tipo === 'gota' ? { largura: 30, altura: 45 } : { largura: 35 }
    return comConfig(d, { ...c, formato: { ...c.formato, ...medidas, tipo } })
  }
  if (tipo === 'retangulo') return aplicarTamanho(d, 1)
  const redondo = tipo === 'circulo'
  return comConfig(d, {
    ...c,
    formato: { ...c.formato, tipo, largura: 100, raio: CONFIG_PADRAO.formato.raio },
    titulo: { ...c.titulo, x: 0, y: redondo ? 36 : 41, altura: redondo ? 5.5 : 7 },
    subtitulo: { ...c.subtitulo, x: 0, y: redondo ? -36 : -41, altura: redondo ? 4.5 : 5 },
    qr: { ...c.qr, x: 0, y: 0, tamanho: redondo ? 56 : 64 },
    furo: { ...c.furo, x: 0, y: redondo ? 45 : 47 },
  })
}

/* ---------- cores prontas ---------- */

/** Combinações com bom contraste e QR mais escuro que o fundo. */
export const COMBINACOES = [
  { nome: 'Branco e preto', base: '#ffffff', relevo: '#000000' },
  { nome: 'Branco e vinho', base: '#ffffff', relevo: '#651424' },
  { nome: 'Branco e azul', base: '#ffffff', relevo: '#143c8c' },
  { nome: 'Amarelo e preto', base: '#ffd23f', relevo: '#000000' },
]

export const coresDe = (d: ConfigProjeto): string[] =>
  d.tipo === 'plaquinha' ? [d.config.plaquinha.corBase, d.config.plaquinha.corQR] : configDe(d)!.cores

export function aplicarCor(d: ConfigProjeto, indice: number, cor: string): ConfigProjeto {
  if (d.tipo === 'plaquinha') {
    const p = d.config.plaquinha
    return { tipo: d.tipo, config: { ...d.config, plaquinha: indice === 0 ? { ...p, corBase: cor } : { ...p, corQR: cor } } }
  }
  const c = configDe(d)!
  const cores = [...c.cores] as ConfigPlaca['cores']
  cores[indice] = cor
  return comConfig(d, { ...c, cores })
}

export const aplicarCombinacao = (d: ConfigProjeto, i: number) =>
  aplicarCor(aplicarCor(d, 0, COMBINACOES[i].base), 1, COMBINACOES[i].relevo)
