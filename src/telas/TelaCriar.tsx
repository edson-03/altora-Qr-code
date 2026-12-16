import { useEffect, useMemo, useRef, useState } from 'react'
import { Aviso } from '../componentes/Aviso.tsx'
import { botao } from '../componentes/estilos.ts'
import { Palco } from '../componentes/Palco.tsx'
import type { Avisar } from '../componentes/Recado.tsx'
import { useConteudoQR } from '../componentes/useConteudoQR.ts'
import { lerMesa } from '../dados/configuracoes.ts'
import { atualizarProjeto, banco, criarProjeto, type ConfigProjeto } from '../dados/projetos.ts'
import { apagarRascunho, salvarRascunho } from '../dados/rascunhos.ts'
import { lerIconeSVG } from '../geometria/svg.ts'
import type { Edicao, Passo } from '../pecas/edicao.ts'
import { espessuraParaNfc, examinar, piorNivel, usaQR, type Correcao } from '../pecas/exame.ts'
import { aplicarCor, aplicarTamanho, comConfig, configDe, tamanhoAtual } from '../pecas/modelos.ts'
import { nomesDe, usePecaGerada } from '../pecas/usePecaGerada.ts'
import { PassoAparencia } from './editor/PassoAparencia.tsx'
import { PassoConteudo } from './editor/PassoConteudo.tsx'
import { PassoImprimir } from './editor/PassoImprimir.tsx'

const PASSOS = ['Conteúdo', 'Aparência', 'Imprimir']

const foto = (e: Edicao) => JSON.stringify([e.dados, e.pedido])

/**
 * Editor em 3 passos para placa, plaquinha e chaveiros.
 * O que muda e ainda não foi guardado vira rascunho na hora: sair ou fechar a aba não perde nada.
 */
export function TelaCriar({
  inicial,
  ehRascunho,
  aoCancelar,
  avisar,
}: {
  inicial: Edicao
  /** Um rascunho retomado já começa com alterações por guardar. */
  ehRascunho: boolean
  aoCancelar: (e: Edicao, pendente: boolean) => void
  avisar: Avisar
}) {
  const [edicao, setEdicao] = useState(inicial)
  const [guardado, setGuardado] = useState(() => (ehRascunho ? '' : foto(inicial)))
  const [semRascunho, setSemRascunho] = useState(false)
  const [mesa] = useState(lerMesa)
  const corpo = useRef<HTMLDivElement>(null)
  const { dados, pedido, passo } = edicao
  const pendente = foto(edicao) !== guardado

  useEffect(() => {
    if (pendente) setSemRascunho(!salvarRascunho(edicao))
    else apagarRascunho(edicao.id)
  }, [edicao, pendente])

  const mudarDados = (novos: ConfigProjeto) => setEdicao((e) => ({ ...e, dados: novos }))
  const irPara = (p: Passo) => {
    setEdicao((e) => ({ ...e, passo: p }))
    // Espera o novo passo aparecer: volta ao topo e anuncia o título.
    setTimeout(() => {
      corpo.current?.scrollTo?.(0, 0)
      document.documentElement.scrollTop = 0
      corpo.current?.querySelector('h2')?.focus({ preventScroll: true })
    })
  }

  const conteudo = useConteudoQR(dados.config.conteudo)
  const config = configDe(dados)
  const svg = config?.icone.svg
  const iconeLido = useMemo(() => (svg ? lerIconeSVG(svg) : null), [svg])
  const iconeOk = iconeLido && !('erro' in iconeLido) ? iconeLido : null
  const { gerada, gerando, erro } = usePecaGerada(dados, conteudo.matrizPrevia, iconeOk, mesa)

  const comIcone = config?.icone.ativo ?? false
  const itens = examinar({
    dados,
    conteudo: { ok: conteudo.resultado.ok, preenchido: conteudo.preenchido, erro: conteudo.resultado.ok ? null : conteudo.resultado.erro },
    gerada,
    erroGeracao: erro,
    icone: {
      erro: comIcone && iconeLido && 'erro' in iconeLido ? iconeLido.erro : null,
      avisos: comIcone ? (iconeOk?.avisos ?? []) : [],
      falta: comIcone && !svg,
    },
    mesa,
  })
  const faltaConteudo = (usaQR(dados) && !conteudo.resultado.ok) || (dados.tipo === 'chaveiro' && config!.titulo.ativo && !nomesDe(dados).length)
  const pronta = gerada !== null && !gerando && !itens.some((i) => i.bloqueia)

  const corrigir = (c: Correcao) => {
    if (c === 'preencher') return irPara(0)
    if (c === 'aumentar') {
      mudarDados(aplicarTamanho(dados, (tamanhoAtual(dados) ?? 0) + 1))
      avisar('Tamanho aumentado.')
    } else if (c === 'cores') {
      const indice = config?.qr.cor || 1
      const novos = aplicarCor(aplicarCor(dados, 0, '#ffffff'), indice, '#000000')
      const k = configDe(novos)
      mudarDados(k ? comConfig(novos, { ...k, qr: { ...k.qr, cor: indice } }) : novos)
      avisar('Cores trocadas para branco e preto.')
    } else if (config) {
      mudarDados(comConfig(dados, { ...config, espessura: espessuraParaNfc(dados) }))
      avisar('Espessura ajustada.')
    }
  }

  /** Guarda em Produção. Devolve a mensagem de erro, se houver. */
  const guardar = async (comoNova: boolean): Promise<string | null> => {
    const { nome, ...extras } = pedido
    if (!nome.trim()) return 'Dê um nome para a peça.'
    if (!Number.isInteger(extras.quantidade) || extras.quantidade < 1) return 'Quantidade: use um número inteiro a partir de 1.'
    try {
      // Se a peça foi apagada enquanto estava aberta, guarda como nova.
      const existe = edicao.projetoId !== null && !comoNova && (await banco.projetos.get(edicao.projetoId))
      let projetoId = edicao.projetoId
      if (existe) await atualizarProjeto(banco, projetoId!, { nome: nome.trim(), ...extras, config: dados.config })
      else projetoId = (await criarProjeto(banco, nome, dados, extras)).id!
      setEdicao((e) => ({ ...e, projetoId }))
      setGuardado(foto(edicao))
      avisar(existe ? 'Alterações guardadas.' : 'Guardada em Produção, na coluna Para imprimir.')
      return null
    } catch (e) {
      return `Não consegui guardar: ${e instanceof Error ? e.message : e}. Tente de novo.`
    }
  }

  const n = gerada?.lote?.total ?? gerada?.cores ?? 0
  const unidade = gerada?.lote ? (n === 1 ? 'chaveiro' : 'chaveiros') : n === 1 ? 'cor' : 'cores'
  return (
    <main className="min-w-0 flex-1 md:grid md:grid-cols-[minmax(0,1fr)_26.25rem]">
      <h1 className="sr-only">{pedido.nome || 'Nova peça'}</h1>
      <Palco
        dados={dados}
        passo={passo}
        matriz={conteudo.matrizPrevia}
        icone={comIcone ? iconeOk : null}
        gerada={gerada}
        gerando={gerando}
        exemplo={faltaConteudo}
        nivel={piorNivel(itens)}
      />
      <div className="flex flex-col bg-superficie md:h-dvh">
        <nav aria-label="Passos" className="flex border-b border-linha">
          {PASSOS.map((p, i) => (
            <button
              key={p}
              type="button"
              aria-current={i === passo ? 'step' : undefined}
              onClick={() => irPara(i as Passo)}
              className={`min-h-14 flex-1 cursor-pointer border-b-3 font-semibold focus-visible:-outline-offset-3 ${i === passo ? 'border-acao text-marca' : 'border-transparent text-tinta-suave hover:bg-fundo'}`}
            >
              {i + 1} {p}
            </button>
          ))}
        </nav>
        <div ref={corpo} className="relative flex-1 space-y-5 px-4 py-5 md:overflow-y-auto md:p-6">
          {semRascunho && (
            <Aviso tipo="atencao">O navegador não deixou guardar o rascunho. Guarde a peça em Produção antes de sair desta tela.</Aviso>
          )}
          {passo === 0 ? (
            <PassoConteudo dados={dados} mudar={mudarDados} conteudo={conteudo} />
          ) : passo === 1 ? (
            <PassoAparencia dados={dados} mudar={mudarDados} />
          ) : (
            <PassoImprimir
              dados={dados}
              itens={itens}
              gerada={gerada}
              gerando={gerando}
              pronta={pronta}
              ladoQR={conteudo.matrizPrevia.lado}
              corrigir={corrigir}
              pedido={pedido}
              mudarPedido={(p) => setEdicao((e) => ({ ...e, pedido: { ...e.pedido, ...p } }))}
              guardada={edicao.projetoId !== null}
              pendente={pendente}
              guardar={guardar}
            />
          )}
        </div>
        <div className="flex justify-between gap-2 border-t border-linha bg-superficie px-4 py-2.5 max-md:sticky max-md:bottom-0 md:px-6 md:py-3.5">
          {passo > 0 ? (
            <button type="button" className={botao.secundario} onClick={() => irPara((passo - 1) as Passo)}>
              Voltar
            </button>
          ) : (
            <button type="button" className={botao.secundario} onClick={() => aoCancelar(edicao, pendente)}>
              {pendente ? 'Cancelar' : 'Fechar'}
            </button>
          )}
          {passo < 2 ? (
            <button type="button" className={`${botao.principal} max-w-66 flex-1 max-md:px-2`} onClick={() => irPara((passo + 1) as Passo)}>
              {passo ? 'Conferir e imprimir' : 'Escolher aparência'}
            </button>
          ) : (
            <button type="button" className={`${botao.principal} max-w-66 flex-1 max-md:px-2`} disabled={!pronta} onClick={() => gerada?.baixar3MF()}>
              Baixar 3MF{pronta && ` (${n} ${unidade})`}
            </button>
          )}
        </div>
      </div>
    </main>
  )
}
