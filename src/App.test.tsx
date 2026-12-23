import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import { banco, criarProjeto } from './dados/projetos.ts'
import { lerRascunhos } from './dados/rascunhos.ts'
import { dadosDoModelo, dadosEmBranco, MODELOS } from './pecas/modelos.ts'

beforeEach(async () => {
  localStorage.clear()
  await banco.projetos.clear()
})
afterEach(cleanup)

const botao = (name: string | RegExp) => screen.getByRole('button', { name })
const clicar = (name: string | RegExp) => fireEvent.click(botao(name))
const digitar = (rotulo: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(rotulo), { target: { value } })
const menu = (name: string | RegExp) => fireEvent.click(within(screen.getByRole('navigation', { name: 'Principal' })).getByRole('button', { name }))
const titulo = () => screen.getByRole('heading', { level: 1 }).textContent

test('o menu leva às quatro telas', () => {
  render(<App />)
  expect(titulo()).toBe('O que vamos imprimir?')
  menu(/Produção/)
  expect(titulo()).toBe('Produção')
  menu('QR dinâmico')
  expect(titulo()).toBe('QR dinâmico')
  menu('Ajustes')
  expect(titulo()).toBe('Ajustes')
  expect(screen.getByLabelText('Largura (mm)')).toBeTruthy()
  menu('Início')
  expect(titulo()).toBe('O que vamos imprimir?')
})

test('o Início oferece os seis modelos e as outras três peças', () => {
  render(<App />)
  for (const nome of [...MODELOS.map((m) => m.nome), 'Chaveiros com nomes', 'Plaquinha só com QR', 'Placa em branco']) {
    clicar(new RegExp(`^${nome}`))
    expect(titulo()).toBe(nome)
    clicar('Fechar')
  }
})

test('do modelo até guardar na produção, e abrir de novo', async () => {
  render(<App />)
  clicar(/^Cardápio/)
  expect(screen.getByText('Exemplo de peça')).toBeTruthy()
  digitar('Endereço', 'cafedaserra.com.br')
  expect(screen.getByText('https://cafedaserra.com.br')).toBeTruthy()
  clicar('Escolher aparência')
  expect((screen.getAllByLabelText('Título')[0] as HTMLInputElement).value).toBe('Cardápio')
  clicar(/^Grande/)
  clicar('Conferir e imprimir')
  digitar('Nome da peça', 'Cardápio da Serra')
  digitar('Cliente (opcional)', 'Café da Serra')
  digitar('Entrega (opcional)', '2030-01-20')
  clicar('Guardar na produção')
  await waitFor(() => expect((botao('Guardar alterações') as HTMLButtonElement).disabled).toBe(true))
  expect(lerRascunhos()).toEqual([])

  const [salvo] = await banco.projetos.toArray()
  expect(salvo).toMatchObject({ nome: 'Cardápio da Serra', cliente: 'Café da Serra', prazo: '2030-01-20', quantidade: 1, etapa: 'gerado', tipo: 'placa' })
  expect(salvo.tipo === 'placa' && salvo.config.placa.formato.largura).toBe(100)

  menu(/Produção/)
  const cartao = await screen.findByRole('article', { name: 'Cardápio da Serra' })
  fireEvent.click(within(cartao).getByRole('button', { name: 'Abrir' }))
  expect(screen.getByRole('heading', { level: 2 }).textContent).toMatch(/imprimir/)
  clicar('1 Conteúdo')
  expect((screen.getByLabelText('Endereço') as HTMLInputElement).value).toBe('cafedaserra.com.br')
})

test('sair sem guardar vira rascunho, e descartar tem volta', () => {
  render(<App />)
  clicar(/^Pix no balcão/)
  digitar('Chave', 'pix@loja.com.br')
  menu('Ajustes')
  menu('Início')
  clicar('Continuar')
  expect((screen.getByLabelText('Chave') as HTMLInputElement).value).toBe('pix@loja.com.br')
  clicar('Cancelar')
  expect(lerRascunhos()).toEqual([])
  clicar('Desfazer')
  expect(lerRascunhos()).toHaveLength(1)
  expect(botao('Continuar')).toBeTruthy()
})

test('só abrir um modelo não deixa rascunho', () => {
  render(<App />)
  clicar(/^Wi-Fi/)
  menu('Início')
  expect(lerRascunhos()).toEqual([])
})

test('alterações em peça guardada voltam ao abrir a peça de novo', async () => {
  await criarProjeto(banco, 'Placa da loja', dadosDoModelo(MODELOS[0]))
  render(<App />)
  menu(/Produção/)
  fireEvent.click(await screen.findByRole('button', { name: 'Abrir' }))
  digitar('Cliente (opcional)', 'Ana')
  menu(/Produção/)
  fireEvent.click(await screen.findByRole('button', { name: 'Abrir' }))
  expect((screen.getByLabelText('Cliente (opcional)') as HTMLInputElement).value).toBe('Ana')
  clicar('Guardar alterações')
  await waitFor(async () => expect((await banco.projetos.toArray()).map((p) => p.cliente)).toEqual(['Ana']))
})

test('chaveiros: conta os nomes e guarda a lista como foi digitada', async () => {
  render(<App />)
  clicar(/^Chaveiros com nomes/)
  digitar('Um por linha', 'Ana\n\nBruno')
  expect(screen.getByText(/^2 chaveiros, de até 50/)).toBeTruthy()
  clicar('3 Imprimir')
  clicar('Guardar na produção')
  await waitFor(async () => expect(await banco.projetos.count()).toBe(1))
  const [p] = await banco.projetos.toArray()
  expect(p.tipo === 'chaveiro' && p.config.nomes).toBe('Ana\n\nBruno')
})

test('a peça de exemplo não pode ser baixada', () => {
  render(<App />)
  clicar(/^Cardápio/)
  clicar('3 Imprimir')
  expect(screen.getByText('Falta o conteúdo do QR')).toBeTruthy()
  expect((botao('Baixar 3MF') as HTMLButtonElement).disabled).toBe(true)
  clicar('Preencher')
  expect(screen.getByLabelText('Endereço')).toBeTruthy()
})

test('o Início mostra a próxima entrega e avança a etapa', async () => {
  await criarProjeto(banco, 'Sem pressa', dadosEmBranco('placa'), { prazo: '2031-01-01' })
  await criarProjeto(banco, 'Urgente', dadosEmBranco('plaquinha'), { prazo: '2020-01-01' })
  render(<App />)
  await screen.findByRole('heading', { name: 'Urgente' })
  expect(titulo()).toBe('Uma entrega pede atenção')
  expect(screen.getByText('Entrega atrasada desde 01/01')).toBeTruthy()
  clicar('Pôr na fila')
  await screen.findByRole('button', { name: 'Começar a imprimir' })
})

test('na aparência, cada ajuste fino continua disponível', () => {
  render(<App />)
  clicar(/^Placa em branco/)
  clicar('2 Aparência')
  for (const rotulo of [
    'Largura (mm)', 'Altura (mm)', 'Raio do canto (mm)', 'Espessura da base (mm)', 'Relevo (mm)', 'Posição X (mm)', 'Posição Y (mm)',
    'Altura da letra (mm)', 'Tamanho com a margem (mm)', 'Diâmetro (mm)', 'Diâmetro do chip (mm)', 'Folga no diâmetro (mm)',
    'Espessura do chip (mm)', 'Altura da camada (mm)', 'Cor 1 (base)', 'Cor 2', 'Cor 3', 'Cor 4', 'Pé de mesa', 'Furo para pendurar',
    'Chip NFC por dentro', 'Ícone ou logotipo',
  ]) {
    expect(screen.getAllByLabelText(rotulo).length, rotulo).toBeGreaterThan(0)
  }
})

test('baixa a imagem do QR em PNG, JPG e SVG', async () => {
  // O jsdom não desenha em canvas: imita só o que a exportação usa.
  vi.stubGlobal('ImageData', class {})
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ putImageData: vi.fn() } as unknown as CanvasRenderingContext2D)
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (pronto, tipo) { pronto(new Blob(['x'], { type: tipo })) })
  const baixados: { nome: string; tipo: string }[] = []
  let ultimo: Blob | null = null
  vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => ((ultimo = b as Blob), 'blob:x'))
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    baixados.push({ nome: this.download, tipo: ultimo!.type })
  })
  try {
    render(<App />)
    clicar(/^Cardápio/)
    expect(screen.queryByRole('button', { name: 'Baixar PNG' })).toBeNull() // só com QR válido
    digitar('Endereço', 'cafedaserra.com.br')
    clicar('Baixar PNG')
    clicar('Baixar JPG')
    clicar('Baixar SVG')
    await waitFor(() => expect(baixados).toHaveLength(3))
    expect(baixados).toEqual(
      expect.arrayContaining([
        { nome: 'qr-link.png', tipo: 'image/png' },
        { nome: 'qr-link.jpg', tipo: 'image/jpeg' },
        { nome: 'qr-link.svg', tipo: 'image/svg+xml' },
      ]),
    )
  } finally {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  }
})