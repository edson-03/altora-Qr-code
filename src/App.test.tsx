import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import App from './App.tsx'

afterEach(cleanup)

test('mostra o menu com as seis telas', () => {
  render(<App />)
  for (const nome of ['Criar', 'Placas', 'Chaveiros', 'Projetos', 'QR dinâmico', 'Configurações']) {
    expect(screen.getByRole('button', { name: nome })).toBeTruthy()
  }
})

test('troca de tela ao clicar no menu', () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Chaveiros' }))
  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Chaveiros')
  expect(screen.getByText('1 nome(s). Nomes compridos ficam com a letra menor para caber.')).toBeTruthy()
})

test('abre a tela Placas com o editor e a tela Configurações com a mesa', () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Placas' }))
  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Placas')
  expect(screen.getByRole('img', { name: 'Vista de cima da placa' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Configurações' }))
  expect(screen.getByLabelText('Largura (mm)')).toBeTruthy()
})
