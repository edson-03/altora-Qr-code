import Dexie, { type Table } from 'dexie'
import { CONFIG_PADRAO, type ConfigPlaca } from '../geometria/editor.ts'

export const ETAPAS = ['gerado', 'fila', 'imprimindo', 'impresso', 'montado', 'entregue'] as const
export type Etapa = (typeof ETAPAS)[number]
export const NOMES_ETAPAS: Record<Etapa, string> = {
  gerado: 'Gerado',
  fila: 'Na fila',
  imprimindo: 'Imprimindo',
  impresso: 'Impresso',
  montado: 'Montado',
  entregue: 'Entregue',
}

export const TIPOS_PROJETO = ['plaquinha', 'placa', 'chaveiro'] as const
export type TipoProjeto = (typeof TIPOS_PROJETO)[number]
export const NOMES_TIPOS: Record<TipoProjeto, string> = { plaquinha: 'Plaquinha', placa: 'Placa', chaveiro: 'Chaveiros' }

/** Conteúdo do QR: o tipo escolhido e os campos preenchidos. */
export type ConteudoSalvo = { tipoId: string; valores: Record<string, string> }

/** Estado da plaquinha da tela Criar. Os números ficam como texto, do jeito que foram digitados. */
export type EstadoPlaquinha = {
  campos: { largura: string; espessura: string; relevo: string; texto: string }
  corBase: string
  corQR: string
}

export const PLAQUINHA_PADRAO: EstadoPlaquinha = {
  campos: { largura: '40', espessura: '1', relevo: '0,6', texto: '' },
  corBase: '#ffffff',
  corQR: '#000000',
}

export type ConfigProjeto =
  | { tipo: 'plaquinha'; config: { conteudo: ConteudoSalvo; plaquinha: EstadoPlaquinha } }
  | { tipo: 'placa'; config: { conteudo: ConteudoSalvo; placa: ConfigPlaca } }
  /** `nomes`: a lista como foi digitada, um nome por linha. */
  | { tipo: 'chaveiro'; config: { conteudo: ConteudoSalvo; chaveiro: ConfigPlaca; nomes: string } }

export type Projeto = {
  id?: number
  nome: string
  observacao: string
  etapa: Etapa
  criadoEm: string
  atualizadoEm: string
} & ConfigProjeto

export class BancoProjetos extends Dexie {
  projetos!: Table<Projeto, number>

  constructor(nome = 'gerador-qr-3d') {
    super(nome)
    this.version(1).stores({ projetos: '++id, nome, tipo, etapa, atualizadoEm' })
  }
}

export const banco = new BancoProjetos()

const agora = () => new Date().toISOString()

export async function criarProjeto(db: BancoProjetos, nome: string, dados: ConfigProjeto): Promise<Projeto> {
  const momento = agora()
  const projeto = { nome: nome.trim(), observacao: '', etapa: 'gerado', criadoEm: momento, atualizadoEm: momento, ...dados } as Projeto
  const id = await db.projetos.add(projeto)
  return { ...projeto, id }
}

/** Troca a configuração, o nome, a observação ou a etapa e atualiza a data de alteração. */
export async function atualizarProjeto(
  db: BancoProjetos,
  id: number,
  mudancas: Partial<Pick<Projeto, 'nome' | 'observacao' | 'etapa'>> & { config?: ConfigProjeto['config'] },
): Promise<void> {
  await db.projetos.update(id, { ...mudancas, atualizadoEm: agora() } as Partial<Projeto>)
}

export async function duplicarProjeto(db: BancoProjetos, id: number): Promise<Projeto> {
  const original = await db.projetos.get(id)
  if (!original) throw new Error('Projeto não encontrado. Ele pode ter sido apagado.')
  const { id: _id, ...resto } = original
  const momento = agora()
  const copia = { ...resto, nome: `${original.nome} (cópia)`, etapa: 'gerado', criadoEm: momento, atualizadoEm: momento } as Projeto
  const novoId = await db.projetos.add(structuredClone(copia))
  return { ...copia, id: novoId }
}

export async function apagarProjeto(db: BancoProjetos, id: number): Promise<void> {
  await db.projetos.delete(id)
}

const normalizar = (t: string) =>
  t
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()

/** Projetos mais recentes primeiro, filtrados por texto (nome ou observação) e etapa. */
export async function listarProjetos(db: BancoProjetos, busca = '', etapa: Etapa | '' = ''): Promise<Projeto[]> {
  const termo = normalizar(busca.trim())
  const todos = await db.projetos.orderBy('atualizadoEm').reverse().toArray()
  return todos.filter(
    (p) => (!etapa || p.etapa === etapa) && (!termo || normalizar(`${p.nome} ${p.observacao}`).includes(termo)),
  )
}

/** Completa com os valores padrão os campos que faltarem numa configuração antiga de placa ou chaveiro. */
export function completarConfigPlaca(salva: Partial<ConfigPlaca>, d: ConfigPlaca = CONFIG_PADRAO): ConfigPlaca {
  return {
    ...d,
    ...salva,
    formato: { ...d.formato, ...salva.formato },
    cores: salva.cores?.length === 4 ? salva.cores : d.cores,
    titulo: { ...d.titulo, ...salva.titulo },
    subtitulo: { ...d.subtitulo, ...salva.subtitulo },
    qr: { ...d.qr, ...salva.qr },
    icone: { ...d.icone, ...salva.icone },
    furo: { ...d.furo, ...salva.furo },
    suporte: { ...d.suporte, ...salva.suporte },
    nfc: { ...d.nfc, ...salva.nfc },
    argola: { ...d.argola, ...salva.argola },
  }
}

/** Completa com os valores padrão os campos que faltarem numa plaquinha antiga. */
export function completarPlaquinha(salva: Partial<EstadoPlaquinha>): EstadoPlaquinha {
  const d = PLAQUINHA_PADRAO
  return { ...d, ...salva, campos: { ...d.campos, ...salva.campos } }
}
