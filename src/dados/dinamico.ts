/** Conversa com o redirecionador do QR dinâmico (pasta /redirecionador). */

export type CodigoDinamico = {
  codigo: string
  nome: string
  destino: string
  ativo: number
  criado_em: string
  atualizado_em: string
  leituras: number
}
export type LeituraDia = { dia: string; total: number }
export type Conexao = { endereco: string; token: string }
export type Resultado<T> = { ok: true; dados: T } | { ok: false; erro: string }

const CHAVE_ENDERECO = 'qr3d.dinamico.endereco'
const CHAVE_TOKEN = 'qr3d.dinamico.token'
/** Endereço publicado; fica gravado nas placas. O serviço local (localhost:8787) é só para testes. */
export const ENDERECO_PADRAO = 'https://qr.altora3d.com.br'

/** O endereço fica neste navegador; o token só até fechar a aba. */
export function lerConexao(): Conexao {
  return {
    endereco: localStorage.getItem(CHAVE_ENDERECO) ?? ENDERECO_PADRAO,
    token: sessionStorage.getItem(CHAVE_TOKEN) ?? '',
  }
}

export function salvarConexao(c: Conexao) {
  localStorage.setItem(CHAVE_ENDERECO, c.endereco)
  sessionStorage.setItem(CHAVE_TOKEN, c.token)
}

const semBarra = (endereco: string) => endereco.trim().replace(/\/+$/, '')

export const linkCurto = (endereco: string, codigo: string) => `${semBarra(endereco)}/q/${codigo}`

async function pedir<T>(c: Conexao, caminho: string, metodo = 'GET', corpo?: unknown): Promise<Resultado<T>> {
  if (!/^https?:\/\//.test(c.endereco.trim())) {
    return { ok: false, erro: 'O endereço do serviço precisa começar com http:// ou https://.' }
  }
  if (!c.token) return { ok: false, erro: 'Digite o token de administração.' }
  let resposta: Response
  try {
    resposta = await fetch(`${semBarra(c.endereco)}/api${caminho}`, {
      method: metodo,
      headers: { Authorization: `Bearer ${c.token}`, ...(corpo ? { 'Content-Type': 'application/json' } : {}) },
      body: corpo ? JSON.stringify(corpo) : undefined,
    })
  } catch {
    return {
      ok: false,
      erro: `Não consegui falar com o serviço em ${c.endereco}. Confira o endereço e a sua internet e tente de novo.`,
    }
  }
  const dados = await resposta.json().catch(() => null)
  if (!resposta.ok) {
    const msg = dados && typeof dados === 'object' && 'erro' in dados ? String(dados.erro) : `O serviço respondeu com erro ${resposta.status}.`
    return { ok: false, erro: msg }
  }
  return { ok: true, dados: dados as T }
}

export const listarCodigos = (c: Conexao) => pedir<CodigoDinamico[]>(c, '/codigos')
export const criarCodigo = (c: Conexao, nome: string, destino: string) =>
  pedir<CodigoDinamico>(c, '/codigos', 'POST', { nome, destino })
export const alterarCodigo = (c: Conexao, codigo: string, mudanca: { nome?: string; destino?: string; ativo?: boolean }) =>
  pedir<CodigoDinamico>(c, `/codigos/${encodeURIComponent(codigo)}`, 'PATCH', mudanca)
export const lerLeituras = (c: Conexao, codigo: string, dias = 30) =>
  pedir<LeituraDia[]>(c, `/codigos/${encodeURIComponent(codigo)}/leituras?dias=${dias}`)
