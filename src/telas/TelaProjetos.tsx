import { useState } from 'react'
import { botao, estiloEntrada, estiloPagina, estiloPainel, estiloTitulo } from '../componentes/estilos.ts'
import { CampoTexto } from '../componentes/Formulario.tsx'
import { QuadroMini } from '../componentes/Miniatura.tsx'
import type { Avisar } from '../componentes/Recado.tsx'
import {
  apagarProjeto,
  atualizarProjeto,
  banco,
  duplicarProjeto,
  ETAPAS,
  filtrarProjetos,
  NOMES_ETAPAS,
  NOMES_TIPOS,
  PROXIMO_PASSO,
  restaurarProjeto,
  type Etapa,
  type Projeto,
} from '../dados/projetos.ts'
import { diasAte, textoPrazo } from '../pecas/prazo.ts'

const COLUNAS: { nome: string; etapas: Etapa[] }[] = [
  { nome: 'Para imprimir', etapas: ['gerado', 'fila'] },
  { nome: 'Na impressora', etapas: ['imprimindo'] },
  { nome: 'Acabamento', etapas: ['impresso', 'montado'] },
  { nome: 'Entregue', etapas: ['entregue'] },
]

const data = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })

/** Leva a peça à etapa seguinte, com "Desfazer". Usado também no Início. */
export async function avancarEtapa(p: Projeto, avisar: Avisar) {
  await mudarEtapa(p, ETAPAS[ETAPAS.indexOf(p.etapa) + 1], avisar)
}

async function mudarEtapa(p: Projeto, etapa: Etapa, avisar: Avisar) {
  await tentar(avisar, async () => {
    await atualizarProjeto(banco, p.id!, { etapa })
    avisar(`${p.nome}: ${NOMES_ETAPAS[etapa].toLowerCase()}`, () => tentar(avisar, () => atualizarProjeto(banco, p.id!, { etapa: p.etapa })))
  })
}

async function tentar(avisar: Avisar, fazer: () => Promise<unknown>) {
  try {
    await fazer()
  } catch (e) {
    avisar(`Não deu certo: ${e instanceof Error ? e.message : e}. Tente de novo.`)
  }
}

type Acoes = { abrir: (p: Projeto) => void; avisar: Avisar }

/** Produção: as peças guardadas, em quadro por fase ou em lista com tudo editável. */
export function TelaProjetos({ projetos, abrir, avisar, irParaInicio }: { projetos: Projeto[] | null; irParaInicio: () => void } & Acoes) {
  const [vista, setVista] = useState<'quadro' | 'lista'>('quadro')
  const [busca, setBusca] = useState('')
  const [etapa, setEtapa] = useState<Etapa | ''>('')
  const achados = filtrarProjetos(projetos ?? [], busca, etapa)
  const acoes = { abrir, avisar }

  return (
    <main className={estiloPagina}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={estiloTitulo}>Produção</h1>
        <div role="group" aria-label="Como ver" className="flex rounded-lg bg-superficie p-0.5 shadow">
          {(['quadro', 'lista'] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={v === vista}
              onClick={() => setVista(v)}
              className="min-h-10 cursor-pointer rounded-controle px-4 font-semibold hover:bg-fundo aria-pressed:bg-marca aria-pressed:text-sobre-marca"
            >
              {v === 'quadro' ? 'Quadro' : 'Lista'}
            </button>
          ))}
        </div>
      </div>

      {projetos?.length === 0 ? (
        <div className={`${estiloPainel} mt-6 max-w-xl`}>
          <h2 className="text-xl font-bold">Nenhuma peça guardada ainda</h2>
          <p className="mt-1 text-tinta-suave">Crie uma peça e, no passo Imprimir, use "Guardar na produção". Ela aparece aqui.</p>
          <button type="button" className={`${botao.forte} mt-4`} onClick={irParaInicio}>
            Criar a primeira peça
          </button>
        </div>
      ) : (
        <>
          <div className="mt-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_12.5rem]">
            <CampoTexto rotulo="Buscar por nome, cliente ou observação" valor={busca} mudar={setBusca} />
            <label className="block">
              <span className="text-[0.9375rem] font-semibold">Mostrar etapa</span>
              <select className={estiloEntrada} value={etapa} onChange={(e) => setEtapa(e.target.value as Etapa | '')}>
                <option value="">Todas</option>
                {ETAPAS.map((e) => (
                  <option key={e} value={e}>
                    {NOMES_ETAPAS[e]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {projetos && !achados.length ? (
            <div className="flex flex-wrap items-center gap-2 py-6 text-tinta-suave">
              <p>Nenhuma peça encontrada com esse filtro.</p>
              <button
                type="button"
                className={botao.texto}
                onClick={() => {
                  setBusca('')
                  setEtapa('')
                }}
              >
                Limpar filtro
              </button>
            </div>
          ) : vista === 'quadro' ? (
            <Quadro projetos={achados} {...acoes} />
          ) : (
            <ul className="mt-6 divide-y divide-linha rounded-bloco border border-linha bg-superficie">
              {achados.map((p) => (
                <ItemLista key={p.id} projeto={p} {...acoes} />
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  )
}

/** Com data de entrega primeiro, da mais próxima para a mais distante. */
const porPrazo = (a: Projeto, b: Projeto) => (a.prazo || '9').localeCompare(b.prazo || '9')

function Quadro({ projetos, ...acoes }: { projetos: Projeto[] } & Acoes) {
  return (
    <div className="mt-6 grid items-start gap-x-4 gap-y-7 md:grid-cols-2 xl:grid-cols-4">
      {COLUNAS.map((c) => {
        const itens = projetos.filter((p) => c.etapas.includes(p.etapa)).sort(porPrazo)
        return (
          <section key={c.nome} aria-label={c.nome} className={itens.length ? '' : 'max-md:hidden'}>
            <h2 className="flex justify-between border-b-3 border-marca pb-2 text-[1.0625rem] font-bold">
              {c.nome}
              <span className="font-normal text-tinta-suave">{itens.length}</span>
            </h2>
            {itens.map((p) => (
              <Cartao key={p.id} projeto={p} {...acoes} />
            ))}
            {!itens.length && <p className="py-4 text-sm text-tinta-suave">Nenhuma peça aqui.</p>}
          </section>
        )
      })}
    </div>
  )
}

function Cartao({ projeto: p, abrir, avisar }: { projeto: Projeto } & Acoes) {
  const quantidade = p.quantidade ?? 1
  const atrasada = p.etapa !== 'entregue' && p.prazo && diasAte(p.prazo) < 0
  return (
    <article aria-label={p.nome} className="mt-3 space-y-2.5 rounded-bloco border border-linha bg-superficie p-3.5">
      <div className="flex gap-3">
        <QuadroMini dados={p} />
        <div className="min-w-0">
          <h3 className="leading-snug font-bold break-words">{p.nome}</h3>
          <p className="text-sm text-tinta-suave">{p.cliente || NOMES_TIPOS[p.tipo]}</p>
        </div>
      </div>
      <p className="text-sm">
        {quantidade} {quantidade === 1 ? 'unidade' : 'unidades'}
        {p.prazo && <span className={atrasada ? 'font-semibold text-ruim' : ''}> · entrega {textoPrazo(p.prazo)}</span>}
        <span className="block text-tinta-suave">
          {NOMES_ETAPAS[p.etapa]}
          {p.observacao && ` · ${p.observacao}`}
        </span>
      </p>
      {p.etapa !== 'entregue' && (
        <button type="button" className={`${botao.secundario} w-full px-2 text-[0.9375rem]`} onClick={() => avancarEtapa(p, avisar)}>
          {PROXIMO_PASSO[p.etapa]}
        </button>
      )}
      <Botoes projeto={p} abrir={abrir} avisar={avisar} />
    </article>
  )
}

function Botoes({ projeto: p, abrir, avisar }: { projeto: Projeto } & Acoes) {
  const apagar = () =>
    tentar(avisar, async () => {
      await apagarProjeto(banco, p.id!)
      avisar(`"${p.nome}" apagada.`, () => tentar(avisar, () => restaurarProjeto(banco, p)))
    })
  const duplicar = () =>
    tentar(avisar, async () => {
      await duplicarProjeto(banco, p.id!)
      avisar(`Cópia de "${p.nome}" criada.`)
    })
  return (
    <div className="flex justify-between text-sm">
      <button type="button" className={botao.texto} onClick={() => abrir(p)}>
        Abrir
      </button>
      <button type="button" className={botao.texto} onClick={duplicar}>
        Duplicar
      </button>
      <button type="button" className={botao.perigoTexto} onClick={apagar}>
        Apagar
      </button>
    </div>
  )
}

function ItemLista({ projeto: p, ...acoes }: { projeto: Projeto } & Acoes) {
  return (
    <li aria-label={p.nome} className="flex flex-wrap items-end gap-x-4 gap-y-3 px-4 py-3.5">
      <QuadroMini dados={p} />
      <div className="min-w-44 flex-[1_1_14rem] self-center">
        <h2 className="leading-snug font-bold break-words">{p.nome}</h2>
        <p className="text-sm text-tinta-suave">
          {[
            NOMES_TIPOS[p.tipo],
            p.cliente || 'sem cliente',
            p.prazo ? `entrega ${textoPrazo(p.prazo)}` : 'sem prazo',
            `criada ${data(p.criadoEm)}`,
            `alterada ${data(p.atualizadoEm)}`,
          ].join(' · ')}
        </p>
      </div>
      <label className="block flex-[1_1_9rem]">
        <span className="text-sm font-semibold">Etapa</span>
        <select className={estiloEntrada} value={p.etapa} onChange={(e) => mudarEtapa(p, e.target.value as Etapa, acoes.avisar)}>
          {ETAPAS.map((e) => (
            <option key={e} value={e}>
              {NOMES_ETAPAS[e]}
            </option>
          ))}
        </select>
      </label>
      <label className="block flex-[1_1_12rem]">
        <span className="text-sm font-semibold">Observação</span>
        <input
          key={p.observacao}
          className={estiloEntrada}
          defaultValue={p.observacao}
          onBlur={(e) => {
            const observacao = e.target.value
            if (observacao === p.observacao) return
            tentar(acoes.avisar, async () => {
              await atualizarProjeto(banco, p.id!, { observacao })
              acoes.avisar('Observação guardada.')
            })
          }}
        />
      </label>
      <Botoes projeto={p} {...acoes} />
    </li>
  )
}
