import 'fake-indexeddb/auto'
import { cleanup, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test } from 'vitest'
import App from '../App.tsx'
import { banco, criarProjeto } from '../dados/projetos.ts'
import { dadosEmBranco } from '../pecas/modelos.ts'

// O banco falso responde devagar quando a suíte inteira roda junto.
configure({ asyncUtilTimeout: 5000 })

beforeEach(async () => {
  localStorage.clear()
  await banco.projetos.clear()
  // Uma peça antiga, sem cliente nem prazo, e uma nova.
  await criarProjeto(banco, 'Placa da padaria', dadosEmBranco('placa'))
  await criarProjeto(banco, 'Chaveiros da turma', dadosEmBranco('chaveiro'), { cliente: 'Escola Aurora', quantidade: 3 })
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: /Produção, 2 em andamento/ }))
})
afterEach(cleanup)

const cartao = (name: string) => screen.findByRole('article', { name })
const etapaDe = async (nome: string) => (await banco.projetos.where('nome').equals(nome).first())?.etapa

test('busca por nome e cliente, sem acento nem maiúscula, e filtra por etapa', async () => {
  await cartao('Placa da padaria')
  const busca = screen.getByLabelText('Buscar por nome, cliente ou observação')
  fireEvent.change(busca, { target: { value: 'AURORA' } })
  expect(screen.queryByRole('article', { name: 'Placa da padaria' })).toBeNull()
  expect(await cartao('Chaveiros da turma')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Mostrar etapa'), { target: { value: 'entregue' } })
  fireEvent.click(await screen.findByRole('button', { name: 'Limpar filtro' }))
  expect(await cartao('Placa da padaria')).toBeTruthy()
})

test('avança a etapa com um toque e desfaz', async () => {
  fireEvent.click(within(await cartao('Placa da padaria')).getByRole('button', { name: 'Pôr na fila' }))
  await waitFor(async () => expect(await etapaDe('Placa da padaria')).toBe('fila'))
  fireEvent.click(await screen.findByRole('button', { name: 'Desfazer' }))
  await waitFor(async () => expect(await etapaDe('Placa da padaria')).toBe('gerado'))
})

test('apagar tem volta e duplicar cria uma cópia', async () => {
  const antes = await banco.projetos.where('nome').equals('Placa da padaria').first()
  fireEvent.click(within(await cartao('Placa da padaria')).getByRole('button', { name: 'Apagar' }))
  await waitFor(async () => expect(await banco.projetos.count()).toBe(1))
  fireEvent.click(await screen.findByRole('button', { name: 'Desfazer' }))
  await waitFor(async () => expect(await banco.projetos.where('nome').equals('Placa da padaria').first()).toEqual(antes))

  fireEvent.click(within(await cartao('Placa da padaria')).getByRole('button', { name: 'Duplicar' }))
  expect(await cartao('Placa da padaria (cópia)')).toBeTruthy()
})

test('na lista, muda para qualquer etapa e edita a observação', async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Lista' }))
  const item = await screen.findByRole('listitem', { name: 'Placa da padaria' })
  fireEvent.change(within(item).getByLabelText('Etapa'), { target: { value: 'montado' } })
  await waitFor(async () => expect(await etapaDe('Placa da padaria')).toBe('montado'))
  const obs = within(await screen.findByRole('listitem', { name: 'Placa da padaria' })).getByLabelText('Observação')
  fireEvent.change(obs, { target: { value: 'PLA fosco' } })
  fireEvent.blur(obs)
  await waitFor(async () => expect((await banco.projetos.where('nome').equals('Placa da padaria').first())?.observacao).toBe('PLA fosco'))
})
