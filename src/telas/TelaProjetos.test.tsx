import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import App from '../App.tsx'
import { banco } from '../dados/projetos.ts'

afterEach(async () => {
  cleanup()
  await banco.projetos.clear()
})

test('salvar na tela Criar, achar em Projetos, buscar, filtrar e abrir de novo', async () => {
  render(<App />)
  fireEvent.change(screen.getByLabelText('Nome do projeto'), { target: { value: 'Placa da padaria' } })
  fireEvent.click(screen.getByRole('button', { name: 'Salvar projeto' }))
  await screen.findByText('Projeto "Placa da padaria" salvo.')
  expect(screen.getByText('Placa da padaria')).toBeTruthy() // "Projeto aberto: ..."

  fireEvent.click(screen.getByRole('button', { name: 'Projetos' }))
  expect(await screen.findByRole('heading', { name: 'Placa da padaria' })).toBeTruthy()

  fireEvent.change(screen.getByLabelText('Buscar por nome ou observação'), { target: { value: 'oficina' } })
  await screen.findByText('Nenhum projeto encontrado com esse filtro.')
  fireEvent.change(screen.getByLabelText('Buscar por nome ou observação'), { target: { value: 'PADARIA' } })
  await screen.findByRole('heading', { name: 'Placa da padaria' })

  fireEvent.change(screen.getAllByLabelText('Etapa')[0], { target: { value: 'entregue' } })
  await screen.findByText('Nenhum projeto encontrado com esse filtro.')
  fireEvent.change(screen.getAllByLabelText('Etapa')[0], { target: { value: 'gerado' } })
  await screen.findByRole('heading', { name: 'Placa da padaria' })

  fireEvent.click(screen.getByRole('button', { name: 'Abrir' }))
  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Criar')
  expect(screen.getByRole('button', { name: 'Salvar alterações' })).toBeTruthy()
})
