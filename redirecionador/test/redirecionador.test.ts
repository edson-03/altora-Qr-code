import { env, SELF } from 'cloudflare:test'
import { beforeEach, describe, expect, test } from 'vitest'
import { ALFABETO, gerarCodigo, TAMANHO_CODIGO, validarDestino } from '../src/index.ts'
import schema from '../schema.sql?raw'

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
const abrir = (codigo: string) => SELF.fetch(`${BASE}/q/${codigo}`, { redirect: 'manual' })

beforeEach(async () => {
  const comandos = schema
    .split(';')
    .map((s) => s.replace(/--.*$/gm, '').trim())
    .filter(Boolean)
  await env.BANCO.batch([...comandos.map((c) => env.BANCO.prepare(c)), env.BANCO.prepare('DELETE FROM leituras'), env.BANCO.prepare('DELETE FROM codigos')])
})

describe('códigos e destinos', () => {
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
    const r = await admin(`/codigos/${codigo}/leituras`)
    const hoje = new Date().toISOString().slice(0, 10)
    expect(await r.json()).toEqual([{ dia: hoje, total: 3 }])
    const lista = (await (await admin('/codigos')).json()) as { leituras: number }[]
    expect(lista[0].leituras).toBe(3)
    // A tabela só tem código, dia e total.
    const colunas = await env.BANCO.prepare('PRAGMA table_info(leituras)').all<{ name: string }>()
    expect(colunas.results.map((c) => c.name)).toEqual(['codigo', 'dia', 'total'])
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
