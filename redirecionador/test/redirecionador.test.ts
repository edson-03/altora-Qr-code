import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, test } from 'vitest'
import servico, { type Env } from '../src/index.ts'
import { ALFABETO, gerarCodigo, TAMANHO_CODIGO, validarDestino } from '../src/regras.ts'
import { criarD1Falso, type D1Falso } from './d1Falso.ts'

const schema = readFileSync(new URL('../schema.sql', import.meta.url), 'utf-8')
let banco: D1Falso
let env: Env
// Tarefas que o Worker deixa rodando depois de responder (ctx.waitUntil).
let pendentes: Promise<unknown>[] = []
const ctx = { waitUntil: (p: Promise<unknown>) => void pendentes.push(p), passThroughOnException: () => {} } as unknown as ExecutionContext
const SELF = { fetch: (url: string, init?: RequestInit) => servico.fetch(new Request(url, init), env, ctx) }

const BASE = 'https://qr.exemplo'
const TOKEN = 'token-de-teste'
const admin = (caminho: string, init: RequestInit = {}, token = TOKEN) =>
  SELF.fetch(`${BASE}/api${caminho}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  })
const criar = async (destino: string, nome = '') => {
  const r = await admin('/codigos', { method: 'POST', body: JSON.stringify({ destino, nome }) })
  expect(r.status).toBe(201)
  return (await r.json()) as { codigo: string; destino: string }
}
const abrir = (codigo: string) => SELF.fetch(`${BASE}/q/${codigo}`)

beforeEach(() => {
  pendentes = []
  banco = criarD1Falso(schema)
  env = { BANCO: banco as unknown as D1Database, TOKEN_ADMIN: TOKEN, ORIGENS: 'http://localhost:5173' }
})

describe('códigos e destinos', () => {
  test('o arquivo principal só exporta o handler (o runtime recusa outras exportações)', async () => {
    expect(Object.keys(await import('../src/index.ts'))).toEqual(['default'])
  })

  test('código tem 7 caracteres do alfabeto sem letras parecidas', () => {
    for (let i = 0; i < 200; i++) {
      const c = gerarCodigo()
      expect(c).toHaveLength(TAMANHO_CODIGO)
      for (const ch of c) expect(ALFABETO).toContain(ch)
      expect(c).not.toMatch(/[01oli]/)
    }
  })

  test('aceita só http e https', () => {
    expect(validarDestino('https://loja.com.br/a?b=1')).toEqual({ ok: true, destino: 'https://loja.com.br/a?b=1' })
    expect(validarDestino('http://loja.com.br').ok).toBe(true)
    for (const ruim of ['javascript:alert(1)', 'data:text/html,oi', 'ftp://x.com', 'loja.com.br', '', 42]) {
      expect(validarDestino(ruim).ok).toBe(false)
    }
  })
})

describe('redirecionamento', () => {
  test('redireciona com 302 sem cache e segue o destino novo depois da troca', async () => {
    const { codigo } = await criar('https://primeiro.com.br')
    let r = await abrir(codigo)
    expect(r.status).toBe(302)
    expect(r.headers.get('Location')).toBe('https://primeiro.com.br/')
    expect(r.headers.get('Cache-Control')).toBe('no-store')

    const troca = await admin(`/codigos/${codigo}`, { method: 'PATCH', body: JSON.stringify({ destino: 'https://segundo.com.br/x' }) })
    expect(troca.status).toBe(200)
    r = await abrir(codigo)
    expect(r.headers.get('Location')).toBe('https://segundo.com.br/x')
  })

  test('código inexistente dá 404 e desligado mostra aviso', async () => {
    expect((await abrir('zzzzzzz')).status).toBe(404)
    const { codigo } = await criar('https://loja.com.br')
    await admin(`/codigos/${codigo}`, { method: 'PATCH', body: JSON.stringify({ ativo: false }) })
    const r = await abrir(codigo)
    expect(r.status).toBe(410)
    expect(r.headers.get('Location')).toBeNull()
    expect(await r.text()).toContain('QR desativado')
  })

  test('conta leituras por dia, sem guardar dados do visitante', async () => {
    const { codigo } = await criar('https://loja.com.br')
    for (let i = 0; i < 3; i++) await abrir(codigo)
    await Promise.all(pendentes)
    const r = await admin(`/codigos/${codigo}/leituras`)
    const hoje = new Date().toISOString().slice(0, 10)
    expect(await r.json()).toEqual([{ dia: hoje, total: 3 }])
    const lista = (await (await admin('/codigos')).json()) as { leituras: number }[]
    expect(lista[0].leituras).toBe(3)
    // A tabela só tem código, dia e total.
    expect(banco.colunas('leituras')).toEqual(['codigo', 'dia', 'total'])
  })

  test('se a contagem falhar, a placa ainda abre o destino', async () => {
    const { codigo } = await criar('https://loja.com.br')
    // Banco que recusa só a gravação da leitura (ex.: limite diário estourado).
    const original = env.BANCO
    env = {
      ...env,
      BANCO: {
        prepare: (sql: string) =>
          sql.startsWith('INSERT INTO leituras')
            ? { bind: () => ({ run: async () => Promise.reject(new Error('limite do dia')) }) }
            : original.prepare(sql),
      } as unknown as D1Database,
    }
    const r = await abrir(codigo)
    expect(r.status).toBe(302)
    expect(r.headers.get('Location')).toBe('https://loja.com.br/')
    await Promise.all(pendentes) // a falha da contagem não vira erro solto
  })
})

describe('administração', () => {
  test('sem token ou com token errado ninguém altera nada', async () => {
    const { codigo } = await criar('https://loja.com.br')
    const tentativas = [
      SELF.fetch(`${BASE}/api/codigos`),
      SELF.fetch(`${BASE}/api/codigos/${codigo}`, { method: 'PATCH', body: JSON.stringify({ destino: 'https://golpe.com' }) }),
      admin(`/codigos/${codigo}`, { method: 'PATCH', body: JSON.stringify({ destino: 'https://golpe.com' }) }, 'errado'),
      admin('/codigos', { method: 'POST', body: JSON.stringify({ destino: 'https://golpe.com' }) }, ''),
    ]
    for (const r of await Promise.all(tentativas)) expect(r.status).toBe(401)
    expect((await abrir(codigo)).headers.get('Location')).toBe('https://loja.com.br/')
  })

  test('recusa destino perigoso ao criar e ao trocar', async () => {
    const r = await admin('/codigos', { method: 'POST', body: JSON.stringify({ destino: 'javascript:alert(1)' }) })
    expect(r.status).toBe(400)
    expect(((await r.json()) as { erro: string }).erro).toMatch(/http/)
    const { codigo } = await criar('https://loja.com.br')
    const t = await admin(`/codigos/${codigo}`, { method: 'PATCH', body: JSON.stringify({ destino: 'data:text/html,oi' }) })
    expect(t.status).toBe(400)
  })

  test('CORS liberado só para o endereço do aplicativo', async () => {
    const pre = (origem: string) => SELF.fetch(`${BASE}/api/codigos`, { method: 'OPTIONS', headers: { Origin: origem } })
    expect((await pre('http://localhost:5173')).headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:5173')
    expect((await pre('https://site-estranho.com')).headers.get('Access-Control-Allow-Origin')).toBeNull()
  })
})
