import { beforeEach, expect, test } from 'vitest'
import { lerMesa, MESA_PADRAO, salvarMesa } from './configuracoes.ts'

beforeEach(() => localStorage.clear())

test('sem nada salvo, usa o padrão', () => {
  expect(lerMesa()).toEqual(MESA_PADRAO)
})

test('salva e lê de volta', () => {
  salvarMesa({ largura: 256, profundidade: 256 })
  expect(lerMesa()).toEqual({ largura: 256, profundidade: 256 })
})

test('valor inválido ou corrompido volta ao padrão', () => {
  localStorage.setItem('gerador-qr-3d:mesa', '{"largura": 10, "profundidade": 200}')
  expect(lerMesa()).toEqual(MESA_PADRAO)
  localStorage.setItem('gerador-qr-3d:mesa', 'lixo')
  expect(lerMesa()).toEqual(MESA_PADRAO)
})
