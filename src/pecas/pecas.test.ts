import { readFileSync } from 'node:fs'
import Module, { type ManifoldToplevel } from 'manifold-3d'
import { parse, type Font } from 'opentype.js'
import { beforeAll, beforeEach, expect, test } from 'vitest'
import { validarBackup } from '../dados/backup.ts'
import type { ConfigProjeto } from '../dados/projetos.ts'
import { lerRascunhos, MAX_RASCUNHOS, salvarRascunho } from '../dados/rascunhos.ts'
import { validarConfig } from '../geometria/editor.ts'
import { gerarPlacaEditor } from '../geometria/placaEditor.ts'
import { gerarMatriz } from '../qr/matriz.ts'
import { comIcone, ligarNfc } from '../telas/editor/PassoAparencia.tsx'
import { trocarTipo } from '../telas/editor/PassoConteudo.tsx'
import { contornoDe } from './contorno.ts'
import { completarDados, novaEdicao } from './edicao.ts'
import { examinar, type EstadoPeca } from './exame.ts'
import { aplicarCombinacao, aplicarFormato, aplicarTamanho, COMBINACOES, comConfig, configDe, dadosDoModelo, dadosEmBranco, MODELOS, tamanhoAtual, TAMANHOS } from './modelos.ts'
import { calcularPreco } from './preco.ts'
import { textoPrazo } from './prazo.ts'
import { errosDeMedida } from './usePecaGerada.ts'

let wasm: ManifoldToplevel
let fonte: Font
beforeAll(async () => {
  wasm = await Module()
  wasm.setup()
  const arquivo = readFileSync('node_modules/@fontsource/roboto/files/roboto-latin-700-normal.woff')
  fonte = parse(new Uint8Array(arquivo).buffer)
})
beforeEach(() => localStorage.clear())

const placa = (d: ConfigProjeto) => configDe(d)!
const mesa = { largura: 220, profundidade: 220 }
const matriz = gerarMatriz('https://exemplo.com.br/cardapio')

function exame(d: ConfigProjeto, extra: Partial<EstadoPeca> = {}) {
  const config = placa(d)
  const r = gerarPlacaEditor(wasm, config, matriz, fonte, null)
  const gerada = { modulo: r.moduloQR, caixas: r.caixas, nfc: r.nfc, medidas: r.medidas, lote: null, letrasPequenas: [] } as never
  return examinar({
    dados: d,
    conteudo: { ok: true, preenchido: true, erro: null },
    gerada,
    erroGeracao: null,
    icone: { erro: null, avisos: [], falta: false },
    mesa,
    ...extra,
  })
}

test('todo modelo, em todo tamanho, formato e cor pronta, sai sem nenhum aviso', () => {
  for (const m of MODELOS) {
    const d = dadosDoModelo(m)
    const variacoes = [
      ...TAMANHOS.placa.map((_, i) => aplicarTamanho(d, i)).slice(1),
      ...(['circulo', 'quadrado'] as const).map((f) => aplicarFormato(d, f)),
      ...COMBINACOES.map((_, i) => aplicarCombinacao(d, i)),
    ]
    for (const v of variacoes) {
      const c = placa(v)
      const comTudo = comConfig(v, ligarNfc({ ...c, suporte: { ativo: c.formato.tipo === 'retangulo' } }, true))
      expect(validarConfig(placa(comTudo))).toEqual([])
      expect((exame(comTudo)).filter((i) => i.nivel !== 'bom'), `${m.nome} ${JSON.stringify(c.formato)}`).toEqual([])
    }
  }
}, 60_000) // gera todos os modelos; demora quando roda junto com o resto

test('o tamanho pronto é reconhecido, e mexer nas medidas vira sob medida', () => {
  for (const tipo of ['placa', 'plaquinha', 'chaveiro'] as const) {
    const d = dadosEmBranco(tipo)
    expect(tamanhoAtual(d)).toBe(1)
    expect(tamanhoAtual(aplicarTamanho(d, 2))).toBe(2)
    expect(errosDeMedida(aplicarTamanho(d, 0))).toEqual([])
  }
  const d = dadosEmBranco('placa')
  const c = placa(d)
  expect(tamanhoAtual(comConfig(d, { ...c, qr: { ...c.qr, x: 3 } }))).toBeNull()
  // Ligar um extra não muda o tamanho.
  expect(tamanhoAtual(comConfig(d, { ...c, suporte: { ativo: true } }))).toBe(1)
})

test('aplicar um tamanho não mexe em texto, cor nem extras', () => {
  const d = aplicarCombinacao(dadosDoModelo(MODELOS[1]), 2)
  const c = placa(comConfig(d, ligarNfc(placa(d), true)))
  const maior = placa(aplicarTamanho(comConfig(d, c), 2))
  expect(maior.titulo.texto).toBe('Pague com Pix')
  expect(maior.cores).toEqual(c.cores)
  expect(maior.nfc).toEqual(c.nfc)
  expect(maior.espessura).toBe(c.espessura)
})

test('erro de medida, conteúdo ou lista de nomes impede baixar; QR pequeno só avisa', () => {
  const d = dadosEmBranco('placa')
  const c = placa(d)
  const semConteudo = exame(d, { conteudo: { ok: false, preenchido: false, erro: 'x' } })
  expect(semConteudo[0]).toMatchObject({ titulo: 'Falta o conteúdo do QR', bloqueia: true, correcao: 'preencher' })

  const fina = examinar({
    dados: comConfig(d, { ...c, nfc: { ...c.nfc, ativo: true } }),
    conteudo: { ok: true, preenchido: true, erro: null },
    gerada: null,
    erroGeracao: null,
    icone: { erro: null, avisos: [], falta: false },
    mesa,
  })
  expect(fina[0]).toMatchObject({ bloqueia: true, correcao: 'espessura' })

  const pequeno = exame(comConfig(d, { ...c, qr: { ...c.qr, tamanho: 15 } }))
  expect(pequeno[0].titulo).toBe('O QR ficou pequeno demais')
  expect(pequeno.some((i) => i.bloqueia)).toBe(false)

  const chaveiros = examinar({
    dados: dadosEmBranco('chaveiro'),
    conteudo: { ok: false, preenchido: false, erro: 'x' },
    gerada: null,
    erroGeracao: null,
    icone: { erro: null, avisos: [], falta: false },
    mesa,
  })
  expect(chaveiros.filter((i) => i.bloqueia).map((i) => i.titulo)).toEqual(['Falta a lista de nomes'])
})

test('trocar o tipo de QR troca os textos prontos, mas não os escritos pelo usuário', () => {
  const d = dadosDoModelo(MODELOS[0])
  expect(placa(trocarTipo(d, 'pix')).titulo.texto).toBe('Pague com Pix')
  const c = placa(d)
  const meu = comConfig(d, { ...c, titulo: { ...c.titulo, texto: 'Meu cardápio' } })
  expect(placa(trocarTipo(meu, 'pix')).titulo.texto).toBe('Meu cardápio')
})

test('o ícone entra no espaço livre embaixo do QR', () => {
  const d = comIcone(dadosEmBranco('placa'), '<svg viewBox="0 0 24 24"><path d="M2 2h20v20H2z"/></svg>')
  const { icone, qr, subtitulo } = placa(d)
  expect(icone.ativo).toBe(true)
  expect(icone.y).toBeLessThan(qr.y - qr.tamanho / 2)
  expect(icone.y).toBeGreaterThan(subtitulo.y)
})

test('contorno inclui a argola e a faixa de texto da plaquinha', () => {
  expect(contornoDe(dadosEmBranco('chaveiro')).sobra).toEqual({ esquerda: 7.5, topo: 0 })
  const p = dadosEmBranco('plaquinha')
  if (p.tipo !== 'plaquinha') throw new Error()
  p.config = { ...p.config, plaquinha: { ...p.config.plaquinha, campos: { ...p.config.plaquinha.campos, texto: 'Menu' } } }
  expect(contornoDe(p).altura).toBeCloseTo(49.6)
})

test('preço e prazo', () => {
  const r = calcularPreco(100, { precoKg: 120, outros: 3, ganho: 100 })
  expect(r.material).toBeCloseTo(12)
  expect(r.total).toBeCloseTo(30)
  const hoje = new Date(2026, 11, 16, 23, 30)
  expect(textoPrazo('2026-12-16', hoje)).toBe('hoje')
  expect(textoPrazo('2026-12-17', hoje)).toBe('amanhã')
  expect(textoPrazo('2026-12-20', hoje)).toBe('em 20/12')
  expect(textoPrazo('2026-12-10', hoje)).toBe('atrasada desde 10/12')
})

test('rascunhos: guarda os cinco mais recentes e completa os antigos', () => {
  for (let i = 0; i < MAX_RASCUNHOS + 2; i++) salvarRascunho(novaEdicao(dadosEmBranco('placa'), `R${i}`))
  expect(lerRascunhos().map((r) => r.pedido.nome)).toEqual(['R6', 'R5', 'R4', 'R3', 'R2'])
  localStorage.setItem('gerador-qr-3d:rascunhos', 'lixo')
  expect(lerRascunhos()).toEqual([])
  const antigo = { tipo: 'placa', config: { conteudo: { tipoId: 'link', valores: {} }, placa: { espessura: 3 } } } as never
  expect(placa(completarDados(antigo))).toMatchObject({ espessura: 3, nfc: { diametro: 25 } })
})

test('backup antigo, sem dados de pedido, e novo, com eles, são aceitos', () => {
  const base = { nome: 'A', observacao: '', etapa: 'gerado', criadoEm: '2026-12-01T10:00:00.000Z', atualizadoEm: '2026-12-01T10:00:00.000Z', ...dadosEmBranco('placa') }
  const backup = (p: object) => validarBackup({ app: 'gerador-qr-3d', versao: 1, exportadoEm: '2026-12-01T10:00:00.000Z', mesa, projetos: [p] })
  expect(backup(base).ok).toBe(true)
  expect(backup({ ...base, cliente: 'Ana', prazo: '2026-12-20', quantidade: 2, venda: { precoKg: 120, outros: 0, ganho: 100 } }).ok).toBe(true)
  expect(backup({ ...base, prazo: '' }).ok).toBe(true)
  expect(backup({ ...base, quantidade: 'dois' }).ok).toBe(false)
})
