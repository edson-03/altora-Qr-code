import { lerPrecoKg } from '../dados/configuracoes.ts'
import {
  completarConfigPlaca,
  completarPlaquinha,
  type ConfigProjeto,
  type Projeto,
  type Venda,
} from '../dados/projetos.ts'
import { CHAVEIRO_PADRAO } from '../geometria/chaveiros.ts'

export type Passo = 0 | 1 | 2

export type DadosPedido = {
  nome: string
  observacao: string
  cliente: string
  prazo: string
  quantidade: number
  venda: Venda
}

/** Uma peça aberta no editor: nova, rascunho ou projeto guardado. */
export type Edicao = {
  /** Identifica o rascunho. */
  id: string
  projetoId: number | null
  passo: Passo
  dados: ConfigProjeto
  pedido: DadosPedido
}

const novoId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

export function novaEdicao(dados: ConfigProjeto, nome: string): Edicao {
  const pedido = { nome, observacao: '', cliente: '', prazo: '', quantidade: 1, venda: { precoKg: lerPrecoKg(), outros: 0, ganho: 100 } }
  return { id: novoId(), projetoId: null, passo: 0, dados, pedido }
}

/** Preenche com os padrões o que faltar em configurações antigas. */
export function completarDados(d: ConfigProjeto): ConfigProjeto {
  if (d.tipo === 'plaquinha') return { tipo: d.tipo, config: { ...d.config, plaquinha: completarPlaquinha(d.config.plaquinha) } }
  if (d.tipo === 'placa') return { tipo: d.tipo, config: { ...d.config, placa: completarConfigPlaca(d.config.placa) } }
  return { tipo: d.tipo, config: { ...d.config, chaveiro: completarConfigPlaca(d.config.chaveiro, CHAVEIRO_PADRAO) } }
}

export function edicaoDoProjeto(p: Projeto): Edicao {
  return {
    id: novoId(),
    projetoId: p.id ?? null,
    passo: 2,
    dados: completarDados({ tipo: p.tipo, config: p.config } as ConfigProjeto),
    pedido: {
      nome: p.nome,
      observacao: p.observacao,
      cliente: p.cliente ?? '',
      prazo: p.prazo ?? '',
      quantidade: p.quantidade ?? 1,
      venda: p.venda ?? { precoKg: lerPrecoKg(), outros: 0, ganho: 100 },
    },
  }
}
