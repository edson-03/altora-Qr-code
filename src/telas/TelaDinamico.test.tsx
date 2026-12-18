import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { TelaDinamico } from './TelaDinamico.tsx'

/** Serviço simulado: guarda os códigos em memória e exige o token "certo". */
function servicoFalso() {
  const codigos: Record<string, { codigo: string; nome: string; destino: string; ativo: number; leituras: number }> = {}
  return vi.fn(async (url: string, init: RequestInit) => {
    const headers = init.headers as Record<string, string>
    if (headers.Authorization !== 'Bearer certo') return Response.json({ erro: 'Token ausente ou incorreto.' }, { status: 401 })
    const caminho = new URL(url).pathname
    const corpo = init.body ? JSON.parse(String(init.body)) : null
    if (caminho === '/api/codigos' && init.method === 'GET') return Response.json(Object.values(codigos))
    if (caminho === '/api/codigos' && init.method === 'POST') {
      const c = { codigo: 'abc2345', nome: corpo.nome, destino: corpo.destino, ativo: 1, leituras: 0 }
      codigos[c.codigo] = c
      return Response.json(c, { status: 201 })
    }
    const codigo = caminho.split('/')[3]
    if (init.method === 'PATCH') {
      const c = codigos[codigo]
      if (corpo.destino) c.destino = corpo.destino
      if (corpo.ativo !== undefined) c.ativo = corpo.ativo ? 1 : 0
      return Response.json(c)
    }
    return Response.json([{ dia: '2026-12-15', total: 3 }])
  })
}

const criarPeca = vi.fn()
let fetchFalso: ReturnType<typeof servicoFalso>
beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  fetchFalso = servicoFalso()
  vi.stubGlobal('fetch', fetchFalso)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const digitar = (rotulo: string, valor: string, raiz: HTMLElement = document.body) =>
  fireEvent.change(within(raiz).getByLabelText(rotulo), { target: { value: valor } })

test('token errado mostra erro e não lista nada', async () => {
  render(<TelaDinamico criarPeca={criarPeca} />)
  digitar('Token de administração', 'errado')
  fireEvent.click(screen.getByRole('button', { name: 'Conectar' }))
  expect((await screen.findByRole('alert')).textContent).toMatch(/Token ausente ou incorreto/)
  expect(screen.queryByText('Novo código')).toBeNull()
})

test('sem token nem chama o serviço', async () => {
  render(<TelaDinamico criarPeca={criarPeca} />)
  fireEvent.click(screen.getByRole('button', { name: 'Conectar' }))
  expect((await screen.findByRole('alert')).textContent).toMatch(/Digite o token/)
  expect(fetchFalso).not.toHaveBeenCalled()
})

test('cria código, troca destino, desliga e mostra leituras', async () => {
  render(<TelaDinamico criarPeca={criarPeca} />)
  digitar('Token de administração', 'certo')
  fireEvent.click(screen.getByRole('button', { name: 'Conectar' }))
  await screen.findByText('Nenhum código ainda.')
  // O token fica só na sessão da aba; o endereço, no navegador.
  expect(sessionStorage.getItem('qr3d.dinamico.token')).toBe('certo')
  expect(JSON.stringify({ ...localStorage })).not.toMatch(/certo/)

  digitar('Nome (para você reconhecer)', 'Loja')
  digitar('Destino', 'minhaloja.com.br')
  fireEvent.click(screen.getByRole('button', { name: 'Criar código' }))
  const item = await screen.findByRole('article', { name: 'Código abc2345' })
  expect(within(item).getByText('https://qr.altora3d.com.br/q/abc2345')).toBeTruthy()
  expect(JSON.parse(String(fetchFalso.mock.calls.at(-1)![1].body))).toEqual({ nome: 'Loja', destino: 'https://minhaloja.com.br' })

  digitar('Destino', 'https://outra.com.br/promo', item)
  fireEvent.click(within(item).getByRole('button', { name: 'Salvar destino' }))
  expect((await screen.findByRole('status')).textContent).toBe('Destino de "Loja" trocado.')

  fireEvent.click(within(item).getByRole('button', { name: 'Desligar' }))
  await waitFor(() => expect(within(item).getByText('Desligado')).toBeTruthy())

  fireEvent.click(within(item).getByRole('button', { name: 'Leituras dos últimos 30 dias' }))
  expect(await within(item).findByText('15/12/2026: 3')).toBeTruthy()
  expect(within(item).getByText('maior dia: 3, em 15/12')).toBeTruthy()

  fireEvent.click(within(item).getByRole('button', { name: 'Criar peça com este link' }))
  expect(criarPeca).toHaveBeenCalledWith('Loja', 'https://qr.altora3d.com.br/q/abc2345')
})

test('destino inválido não vai para o serviço', async () => {
  render(<TelaDinamico criarPeca={criarPeca} />)
  digitar('Token de administração', 'certo')
  fireEvent.click(screen.getByRole('button', { name: 'Conectar' }))
  await screen.findByText('Nenhum código ainda.')
  const chamadas = fetchFalso.mock.calls.length
  digitar('Destino', 'javascript:alert(1)')
  fireEvent.click(screen.getByRole('button', { name: 'Criar código' }))
  expect((await screen.findByRole('alert')).textContent).toMatch(/http:\/\/ ou https:\/\//)
  expect(fetchFalso.mock.calls.length).toBe(chamadas)
})
