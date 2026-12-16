import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import App from './App.tsx'

afterEach(cleanup)

test('mostra o menu com as cinco telas', () => {
  render(<App />)
  for (const nome of ['Criar', 'Placas', 'Chaveiros', 'Projetos', 'Configurações']) {
    expect(screen.getByRole('button', { name: nome })).toBeTruthy()
  }
})

test('troca de tela ao clicar no menu', () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Chaveiros' }))
  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Chaveiros')
})
