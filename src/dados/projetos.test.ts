import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { CHAVEIRO_PADRAO } from '../geometria/chaveiros.ts'
import { CONFIG_PADRAO } from '../geometria/editor.ts'
import { importarBackup, montarBackup, validarBackup } from './backup.ts'
import {
  apagarProjeto,
  atualizarProjeto,
  BancoProjetos,
  completarConfigPlaca,
  completarPlaquinha,
  criarProjeto,
  duplicarProjeto,
  listarProjetos,
  PLAQUINHA_PADRAO,
  type ConfigProjeto,
} from './projetos.ts'

let db: BancoProjetos
let nomeBanco: string
let contador = 0

beforeEach(() => {
  nomeBanco = `teste-${contador++}`
  db = new BancoProjetos(nomeBanco)
})
afterEach(() => db.close())

const conteudo = { tipoId: 'wifi', valores: { rede: 'Casa', senha: 'segredo123', seguranca: 'WPA', oculta: '' } }
const plaquinha: ConfigProjeto = { tipo: 'plaquinha', config: { conteudo, plaquinha: PLAQUINHA_PADRAO } }
const placa: ConfigProjeto = { tipo: 'placa', config: { conteudo, placa: CONFIG_PADRAO } }
const chaveiro: ConfigProjeto = { tipo: 'chaveiro', config: { conteudo, chaveiro: CHAVEIRO_PADRAO, nomes: 'Ana\nBia' } }

describe('projetos no IndexedDB', () => {
  test('salvar, abrir e continuar lá depois de reabrir o banco', async () => {
    const p = await criarProjeto(db, '  Wi-Fi da loja ', plaquinha)
    expect(p).toMatchObject({ nome: 'Wi-Fi da loja', etapa: 'gerado', observacao: '' })
    db.close()
    db = new BancoProjetos(nomeBanco)
    const lido = await db.projetos.get(p.id!)
    expect(lido).toEqual(p)
  })

  test('alterar etapa, observação e configuração muda a data de alteração', async () => {
    const p = await criarProjeto(db, 'Placa', placa)
    await new Promise((r) => setTimeout(r, 5))
    const nova = { conteudo, placa: { ...CONFIG_PADRAO, espessura: 3 } }
    await atualizarProjeto(db, p.id!, { etapa: 'fila', observacao: 'Cliente João', config: nova })
    const lido = await db.projetos.get(p.id!)
    expect(lido).toMatchObject({ etapa: 'fila', observacao: 'Cliente João', criadoEm: p.criadoEm })
    expect(lido!.tipo === 'placa' && lido!.config.placa.espessura).toBe(3)
    expect(lido!.atualizadoEm > p.atualizadoEm).toBe(true)
  })

  test('duplicar cria cópia independente na etapa "gerado"', async () => {
    const p = await criarProjeto(db, 'Original', placa)
    await atualizarProjeto(db, p.id!, { etapa: 'entregue' })
    const copia = await duplicarProjeto(db, p.id!)
    expect(copia.id).not.toBe(p.id)
    expect(copia).toMatchObject({ nome: 'Original (cópia)', etapa: 'gerado' })
    await atualizarProjeto(db, copia.id!, { config: { conteudo, placa: { ...CONFIG_PADRAO, relevo: 1 } } })
    const original = await db.projetos.get(p.id!)
    expect(original!.tipo === 'placa' && original!.config.placa.relevo).toBe(0.6)
  })

  test('buscar por nome ou observação, sem acento, e filtrar por etapa', async () => {
    const a = await criarProjeto(db, 'Cardápio Café', plaquinha)
    await criarProjeto(db, 'Wi-Fi', plaquinha)
    const c = await criarProjeto(db, 'Pix', placa)
    await atualizarProjeto(db, c.id!, { observacao: 'entregar ao cafe da esquina', etapa: 'fila' })
    expect((await listarProjetos(db, 'cafe')).map((p) => p.id).sort()).toEqual([a.id, c.id].sort())
    expect((await listarProjetos(db, '', 'fila')).map((p) => p.id)).toEqual([c.id])
    expect(await listarProjetos(db)).toHaveLength(3)
    expect((await listarProjetos(db))[0].id).toBe(c.id) // mais recente primeiro
  })

  test('apagar', async () => {
    const p = await criarProjeto(db, 'Apagar', plaquinha)
    await apagarProjeto(db, p.id!)
    expect(await db.projetos.count()).toBe(0)
  })
})

describe('backup', () => {
  const mesa = { largura: 256, profundidade: 256 }

  test('exportar e importar em outro banco devolve os mesmos dados', async () => {
    await criarProjeto(db, 'Um', plaquinha)
    await criarProjeto(db, 'Chaveiros', chaveiro)
    const dois = await criarProjeto(db, 'Dois', placa)
    await atualizarProjeto(db, dois.id!, { etapa: 'impresso', observacao: 'ok' })
    const backup = await montarBackup(db, mesa)
    const json = JSON.parse(JSON.stringify(backup))

    const validado = validarBackup(json)
    expect(validado.ok).toBe(true)
    const outro = new BancoProjetos(`${nomeBanco}-outro`)
    await importarBackup(outro, (validado as { ok: true; backup: typeof backup }).backup, 'adicionar')
    const sem = (ps: { id?: number }[]) => ps.map(({ id: _id, ...r }) => r)
    expect(sem(await outro.projetos.orderBy('id').toArray())).toEqual(sem(await db.projetos.orderBy('id').toArray()))
    expect(json.versao).toBe(1)
    expect(json.mesa).toEqual(mesa)
    outro.close()
  })

  test('adicionar mantém os projetos atuais; substituir troca todos', async () => {
    await criarProjeto(db, 'Existente', plaquinha)
    const outro = new BancoProjetos(`${nomeBanco}-b`)
    await criarProjeto(outro, 'Do backup', placa)
    const backup = await montarBackup(outro, mesa)
    outro.close()

    await importarBackup(db, backup, 'adicionar')
    expect((await db.projetos.toArray()).map((p) => p.nome).sort()).toEqual(['Do backup', 'Existente'])
    await importarBackup(db, backup, 'substituir')
    expect((await db.projetos.toArray()).map((p) => p.nome)).toEqual(['Do backup'])
  })

  test('recusa arquivo inválido com mensagem clara', async () => {
    await criarProjeto(db, 'Bom', plaquinha)
    const bom = JSON.parse(JSON.stringify(await montarBackup(db, mesa)))

    expect(validarBackup({ ...bom, app: 'outro' })).toEqual({ ok: false, erro: expect.stringMatching(/não é um backup deste aplicativo/) })
    expect(validarBackup({ ...bom, versao: 2 })).toEqual({ ok: false, erro: expect.stringMatching(/versão 2/) })
    expect(validarBackup({ ...bom, projetos: [{ ...bom.projetos[0], etapa: 'vendido' }] })).toEqual({
      ok: false,
      erro: expect.stringMatching(/Projeto 1 \("Bom"\): etapa "vendido" desconhecida/),
    })
    const semConfig = { ...bom.projetos[0] }
    delete semConfig.config
    expect(validarBackup({ ...bom, projetos: [semConfig] })).toEqual({ ok: false, erro: expect.stringMatching(/"config" faltando/) })
    const semNomes = { ...bom.projetos[0], tipo: 'chaveiro', config: { conteudo, chaveiro: CHAVEIRO_PADRAO } }
    expect(validarBackup({ ...bom, projetos: [semNomes] }).ok).toBe(false)
    expect(validarBackup(null).ok).toBe(false)
    expect(validarBackup({ ...bom, mesa: undefined }).ok).toBe(false)
  })
})

describe('compatibilidade com configurações antigas', () => {
  test('placa sem os campos novos recebe os padrões', () => {
    const antiga = { formato: { tipo: 'circulo', largura: 60 }, espessura: 3 } as never
    const c = completarConfigPlaca(antiga)
    expect(c.espessura).toBe(3)
    expect(c.formato).toEqual({ tipo: 'circulo', largura: 60, altura: CONFIG_PADRAO.formato.altura, raio: CONFIG_PADRAO.formato.raio })
    expect(c.nfc).toEqual(CONFIG_PADRAO.nfc)
    expect(c.furo).toEqual(CONFIG_PADRAO.furo)
  })

  test('placa antiga sem argola recebe a argola desligada', () => {
    const { argola: _a, ...antiga } = CONFIG_PADRAO
    expect(completarConfigPlaca(antiga as never).argola).toEqual({ ativo: false, diametro: 5, lado: 'topo' })
  })

  test('plaquinha sem o texto recebe o padrão', () => {
    expect(completarPlaquinha({ campos: { largura: '50' } } as never).campos).toEqual({ ...PLAQUINHA_PADRAO.campos, largura: '50' })
  })
})
