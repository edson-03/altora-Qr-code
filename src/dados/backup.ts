import type { Mesa } from '../geometria/layout.ts'
import { ETAPAS, TIPOS_PROJETO, type BancoProjetos, type Projeto } from './projetos.ts'

export const APP_BACKUP = 'gerador-qr-3d'
export const VERSAO_BACKUP = 1

export type Backup = {
  app: typeof APP_BACKUP
  versao: number
  exportadoEm: string
  mesa: Mesa
  projetos: Omit<Projeto, 'id'>[]
}

export async function montarBackup(db: BancoProjetos, mesa: Mesa): Promise<Backup> {
  const projetos = (await db.projetos.orderBy('id').toArray()).map(({ id: _id, ...resto }) => resto)
  return { app: APP_BACKUP, versao: VERSAO_BACKUP, exportadoEm: new Date().toISOString(), mesa, projetos }
}

const ehObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const ehTexto = (v: unknown): v is string => typeof v === 'string'
const ehData = (v: unknown) => ehTexto(v) && !Number.isNaN(Date.parse(v))
const ehCor = (v: unknown) => ehTexto(v) && /^#[0-9a-f]{6}$/i.test(v)

/** Primeiro problema encontrado num projeto, ou null se estiver certo. */
function problemaProjeto(p: unknown): string | null {
  if (!ehObjeto(p)) return 'não é um projeto'
  if (!ehTexto(p.nome) || !p.nome.trim()) return 'campo "nome" vazio ou inválido'
  if (!ehTexto(p.observacao)) return 'campo "observacao" inválido'
  if (!TIPOS_PROJETO.includes(p.tipo as never)) return `tipo "${String(p.tipo)}" desconhecido`
  if (!ETAPAS.includes(p.etapa as never)) return `etapa "${String(p.etapa)}" desconhecida`
  if (p.cliente !== undefined && !ehTexto(p.cliente)) return 'campo "cliente" inválido'
  if (p.prazo !== undefined && p.prazo !== '' && !ehData(p.prazo)) return 'campo "prazo" não é uma data'
  if (p.quantidade !== undefined && typeof p.quantidade !== 'number') return 'campo "quantidade" não é um número'
  if (p.venda !== undefined && !(ehObjeto(p.venda) && Object.values(p.venda).every((v) => typeof v === 'number'))) {
    return 'valores do preço de venda inválidos'
  }
  if (!ehData(p.criadoEm)) return 'campo "criadoEm" não é uma data'
  if (!ehData(p.atualizadoEm)) return 'campo "atualizadoEm" não é uma data'

  const c = p.config
  if (!ehObjeto(c)) return 'campo "config" faltando'
  const conteudo = c.conteudo
  if (!ehObjeto(conteudo) || !ehTexto(conteudo.tipoId) || !ehObjeto(conteudo.valores)) return 'conteúdo do QR inválido'
  if (!Object.values(conteudo.valores).every(ehTexto)) return 'campos do QR precisam ser texto'

  if (p.tipo === 'plaquinha') {
    const q = c.plaquinha
    if (!ehObjeto(q) || !ehObjeto(q.campos)) return 'medidas da plaquinha faltando'
    if (!Object.values(q.campos).every(ehTexto)) return 'medidas da plaquinha precisam ser texto'
    if (!ehCor(q.corBase) || !ehCor(q.corQR)) return 'cores da plaquinha inválidas'
  } else {
    const placa = p.tipo === 'placa' ? c.placa : c.chaveiro
    const nome = p.tipo === 'placa' ? 'da placa' : 'do chaveiro'
    if (!ehObjeto(placa) || !ehObjeto(placa.formato)) return `configuração ${nome} faltando`
    if (placa.cores !== undefined && !(Array.isArray(placa.cores) && placa.cores.every(ehCor))) return `cores ${nome} inválidas`
    if (p.tipo === 'chaveiro' && !ehTexto(c.nomes)) return 'lista de nomes do chaveiro inválida'
  }
  return null
}

export type ResultadoValidacao = { ok: true; backup: Backup } | { ok: false; erro: string }

/** Confere o arquivo inteiro antes de gravar qualquer coisa. */
export function validarBackup(dados: unknown): ResultadoValidacao {
  if (!ehObjeto(dados) || dados.app !== APP_BACKUP) {
    return { ok: false, erro: 'Este arquivo não é um backup deste aplicativo. Escolha o arquivo .json exportado em Ajustes.' }
  }
  if (typeof dados.versao !== 'number' || dados.versao < 1) return { ok: false, erro: 'Backup sem número de versão válido.' }
  if (dados.versao > VERSAO_BACKUP) {
    return { ok: false, erro: `Backup da versão ${dados.versao}, mais nova que esta (${VERSAO_BACKUP}). Atualize o aplicativo antes de importar.` }
  }
  if (!Array.isArray(dados.projetos)) return { ok: false, erro: 'Backup sem a lista de projetos.' }
  for (let i = 0; i < dados.projetos.length; i++) {
    const problema = problemaProjeto(dados.projetos[i])
    if (problema) {
      const nome = ehObjeto(dados.projetos[i]) && ehTexto(dados.projetos[i].nome) ? ` ("${dados.projetos[i].nome}")` : ''
      return { ok: false, erro: `Projeto ${i + 1}${nome}: ${problema}. Nada foi importado.` }
    }
  }
  const mesa = dados.mesa
  if (!ehObjeto(mesa) || typeof mesa.largura !== 'number' || typeof mesa.profundidade !== 'number') {
    return { ok: false, erro: 'Backup sem o tamanho da mesa. Nada foi importado.' }
  }
  return { ok: true, backup: dados as unknown as Backup }
}

/** "adicionar" mantém os projetos atuais; "substituir" apaga todos e grava os do backup. Tudo ou nada. */
export async function importarBackup(db: BancoProjetos, backup: Backup, modo: 'adicionar' | 'substituir'): Promise<number> {
  await db.transaction('rw', db.projetos, async () => {
    if (modo === 'substituir') await db.projetos.clear()
    await db.projetos.bulkAdd(backup.projetos.map((p) => ({ ...p }) as Projeto))
  })
  return backup.projetos.length
}
