/**
 * Redirecionador do QR dinâmico.
 * GET /q/:codigo  -> 302 para o destino (conta a leitura do dia, sem guardar nada do visitante).
 * /api/...        -> administração, só com o token (Authorization: Bearer ...).
 */

export interface Env {
  BANCO: D1Database
  TOKEN_ADMIN: string
  ORIGENS: string
}

/** Sem 0, o, 1, l e i, que se confundem. */
export const ALFABETO = '23456789abcdefghjkmnpqrstuvwxyz'
export const TAMANHO_CODIGO = 7
const MAX_DESTINO = 2000
const MAX_NOME = 60

type Codigo = { codigo: string; nome: string; destino: string; ativo: number; criado_em: string; atualizado_em: string }

export function gerarCodigo(): string {
  // Sorteio sem viés: descarta bytes acima do maior múltiplo do tamanho do alfabeto.
  const limite = 256 - (256 % ALFABETO.length)
  let codigo = ''
  while (codigo.length < TAMANHO_CODIGO) {
    for (const b of crypto.getRandomValues(new Uint8Array(16))) {
      if (b < limite && codigo.length < TAMANHO_CODIGO) codigo += ALFABETO[b % ALFABETO.length]
    }
  }
  return codigo
}

/** Devolve o destino normalizado ou uma mensagem de erro. */
export function validarDestino(valor: unknown): { ok: true; destino: string } | { ok: false; erro: string } {
  if (typeof valor !== 'string' || !valor.trim()) return { ok: false, erro: 'Informe o destino.' }
  if (valor.length > MAX_DESTINO) return { ok: false, erro: `O destino passa de ${MAX_DESTINO} caracteres.` }
  let url: URL
  try {
    url = new URL(valor.trim())
  } catch {
    return { ok: false, erro: 'O destino não é um endereço válido. Use um link completo, começando com https://.' }
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { ok: false, erro: 'O destino precisa começar com http:// ou https://.' }
  }
  return { ok: true, destino: url.href }
}

const hoje = () => new Date().toISOString().slice(0, 10)
const agora = () => new Date().toISOString()

function pagina(status: number, titulo: string, texto: string): Response {
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo}</title></head><body style="font-family:system-ui,sans-serif;max-width:32rem;margin:4rem auto;padding:0 1rem;color:#1e293b"><h1 style="font-size:1.4rem">${titulo}</h1><p>${texto}</p></body></html>`
  return new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}

async function redirecionar(env: Env, codigo: string): Promise<Response> {
  const linha = await env.BANCO.prepare('SELECT destino, ativo FROM codigos WHERE codigo = ?')
    .bind(codigo)
    .first<Pick<Codigo, 'destino' | 'ativo'>>()
  if (!linha) return pagina(404, 'QR não encontrado', 'Este código não existe. Confira se o QR está inteiro e bem iluminado.')
  if (!linha.ativo) return pagina(410, 'QR desativado', 'Este QR foi desativado pelo responsável.')
  await env.BANCO.prepare(
    'INSERT INTO leituras (codigo, dia, total) VALUES (?, ?, 1) ON CONFLICT (codigo, dia) DO UPDATE SET total = total + 1',
  )
    .bind(codigo, hoje())
    .run()
  return new Response(null, { status: 302, headers: { Location: linha.destino, 'Cache-Control': 'no-store' } })
}

/** Compara o token em tempo constante (os resumos têm sempre o mesmo tamanho). */
async function tokenValido(env: Env, pedido: Request): Promise<boolean> {
  if (!env.TOKEN_ADMIN) return false
  const recebido = (pedido.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const resumo = async (t: string) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))
  const [a, b] = await Promise.all([resumo(recebido), resumo(env.TOKEN_ADMIN)])
  return crypto.subtle.timingSafeEqual(a, b)
}

function cabecalhosCors(env: Env, pedido: Request): Record<string, string> {
  const origem = pedido.headers.get('Origin')
  const permitidas = env.ORIGENS.split(',').map((o) => o.trim())
  if (!origem || !permitidas.includes(origem)) return { Vary: 'Origin' }
  return {
    'Access-Control-Allow-Origin': origem,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  }
}

async function lerJson(pedido: Request): Promise<Record<string, unknown> | null> {
  try {
    const corpo = await pedido.json()
    return corpo && typeof corpo === 'object' && !Array.isArray(corpo) ? (corpo as Record<string, unknown>) : null
  } catch {
    return null
  }
}

function lerNome(valor: unknown): string | null {
  if (valor === undefined) return ''
  if (typeof valor !== 'string' || valor.trim().length > MAX_NOME) return null
  return valor.trim()
}

async function administrar(env: Env, pedido: Request, partes: string[]): Promise<Response> {
  const json = (dados: unknown, status = 200) => Response.json(dados, { status, headers: { 'Cache-Control': 'no-store' } })
  const erro = (mensagem: string, status: number) => json({ erro: mensagem }, status)

  if (!(await tokenValido(env, pedido))) return erro('Token ausente ou incorreto. Confira o token nas configurações do QR dinâmico.', 401)

  // /api/codigos
  if (partes.length === 1 && partes[0] === 'codigos') {
    if (pedido.method === 'GET') {
      const { results } = await env.BANCO.prepare(
        `SELECT c.*, COALESCE(SUM(l.total), 0) AS leituras FROM codigos c
         LEFT JOIN leituras l ON l.codigo = c.codigo GROUP BY c.codigo ORDER BY c.criado_em DESC`,
      ).all()
      return json(results)
    }
    if (pedido.method === 'POST') {
      const corpo = await lerJson(pedido)
      if (!corpo) return erro('Corpo do pedido inválido.', 400)
      const destino = validarDestino(corpo.destino)
      if (!destino.ok) return erro(destino.erro, 400)
      const nome = lerNome(corpo.nome)
      if (nome === null) return erro(`O nome precisa ter até ${MAX_NOME} caracteres.`, 400)
      // Em caso raro de código repetido, sorteia de novo.
      for (let tentativa = 0; tentativa < 5; tentativa++) {
        const codigo = gerarCodigo()
        const data = agora()
        const r = await env.BANCO.prepare(
          'INSERT OR IGNORE INTO codigos (codigo, nome, destino, ativo, criado_em, atualizado_em) VALUES (?, ?, ?, 1, ?, ?)',
        )
          .bind(codigo, nome, destino.destino, data, data)
          .run()
        if (r.meta.changes === 1) {
          return json({ codigo, nome, destino: destino.destino, ativo: 1, criado_em: data, atualizado_em: data, leituras: 0 }, 201)
        }
      }
      return erro('Não foi possível gerar um código novo. Tente de novo.', 500)
    }
    return erro('Método não permitido.', 405)
  }

  // /api/codigos/:codigo e /api/codigos/:codigo/leituras
  if (partes[0] === 'codigos' && partes.length >= 2) {
    const codigo = partes[1].toLowerCase()
    const existente = await env.BANCO.prepare('SELECT * FROM codigos WHERE codigo = ?').bind(codigo).first<Codigo>()
    if (!existente) return erro('Código não encontrado.', 404)

    if (partes.length === 2 && pedido.method === 'PATCH') {
      const corpo = await lerJson(pedido)
      if (!corpo) return erro('Corpo do pedido inválido.', 400)
      let { destino, nome, ativo } = existente
      if (corpo.destino !== undefined) {
        const v = validarDestino(corpo.destino)
        if (!v.ok) return erro(v.erro, 400)
        destino = v.destino
      }
      if (corpo.nome !== undefined) {
        const n = lerNome(corpo.nome)
        if (n === null) return erro(`O nome precisa ter até ${MAX_NOME} caracteres.`, 400)
        nome = n
      }
      if (corpo.ativo !== undefined) {
        if (typeof corpo.ativo !== 'boolean') return erro('"ativo" precisa ser verdadeiro ou falso.', 400)
        ativo = corpo.ativo ? 1 : 0
      }
      const data = agora()
      await env.BANCO.prepare('UPDATE codigos SET destino = ?, nome = ?, ativo = ?, atualizado_em = ? WHERE codigo = ?')
        .bind(destino, nome, ativo, data, codigo)
        .run()
      return json({ ...existente, destino, nome, ativo, atualizado_em: data })
    }

    if (partes.length === 3 && partes[2] === 'leituras' && pedido.method === 'GET') {
      const dias = Math.min(Math.max(Number(new URL(pedido.url).searchParams.get('dias')) || 30, 1), 365)
      const inicio = new Date(Date.now() - (dias - 1) * 86_400_000).toISOString().slice(0, 10)
      const { results } = await env.BANCO.prepare('SELECT dia, total FROM leituras WHERE codigo = ? AND dia >= ? ORDER BY dia')
        .bind(codigo, inicio)
        .all()
      return json(results)
    }
    return erro('Método não permitido.', 405)
  }
  return erro('Rota não encontrada.', 404)
}

export default {
  async fetch(pedido: Request, env: Env): Promise<Response> {
    const url = new URL(pedido.url)
    const partes = url.pathname.split('/').filter(Boolean)

    if (partes[0] === 'q' && partes.length === 2 && (pedido.method === 'GET' || pedido.method === 'HEAD')) {
      return redirecionar(env, partes[1].toLowerCase())
    }

    if (partes[0] === 'api') {
      const cors = cabecalhosCors(env, pedido)
      if (pedido.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
      const resposta = await administrar(env, pedido, partes.slice(1))
      const comCors = new Response(resposta.body, resposta)
      for (const [k, v] of Object.entries(cors)) comCors.headers.set(k, v)
      return comCors
    }

    return pagina(404, 'Página não encontrada', 'Este endereço só serve para os QR dinâmicos.')
  },
} satisfies ExportedHandler<Env>
