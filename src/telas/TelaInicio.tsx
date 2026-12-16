import { botao, estiloPagina, estiloTitulo } from '../componentes/estilos.ts'
import { Miniatura, QuadroMini } from '../componentes/Miniatura.tsx'
import { NOMES_ETAPAS, PROXIMO_PASSO, type ConfigProjeto, type Projeto } from '../dados/projetos.ts'
import type { Edicao } from '../pecas/edicao.ts'
import { dadosDoModelo, dadosEmBranco, MODELOS } from '../pecas/modelos.ts'
import { diasAte, textoPrazo } from '../pecas/prazo.ts'

const CARTOES = MODELOS.map((m) => ({ ...m, dados: dadosDoModelo(m) }))

const OUTRAS = [
  { tipo: 'chaveiro', nome: 'Chaveiros com nomes', detalhe: 'Cole a lista e gere todos de uma vez' },
  { tipo: 'plaquinha', nome: 'Plaquinha só com QR', detalhe: 'Pequena, em 3MF ou STL' },
  { tipo: 'placa', nome: 'Placa em branco', detalhe: 'Você escolhe tudo' },
] as const

const balcao = 'bg-[linear-gradient(var(--color-parede)_75%,var(--color-balcao)_75%)]'
const sombra = 'drop-shadow-[4px_6px_4px_rgb(18_55_66/0.35)]'

export function TelaInicio({
  projetos,
  rascunhos,
  criar,
  abrir,
  avancar,
  irParaProducao,
  continuar,
  descartar,
}: {
  projetos: Projeto[]
  rascunhos: Edicao[]
  criar: (dados: ConfigProjeto, nome: string) => void
  abrir: (p: Projeto) => void
  avancar: (p: Projeto) => void
  irParaProducao: () => void
  continuar: (r: Edicao) => void
  descartar: (r: Edicao) => void
}) {
  return (
    <main className={estiloPagina}>
      {rascunhos.map((r) => (
        <section key={r.id} aria-label={`Rascunho ${r.pedido.nome}`} className="mb-3 flex flex-wrap items-center gap-x-3.5 gap-y-2 rounded-bloco border border-linha bg-superficie px-4 py-3">
          <QuadroMini dados={r.dados} />
          <div className="min-w-36 flex-1">
            <p className="font-bold">{r.pedido.nome || 'Peça sem nome'}</p>
            <p className="text-sm text-tinta-suave">
              {r.projetoId ? 'Alterações não guardadas' : `Você parou no passo ${r.passo + 1} de 3`}
            </p>
          </div>
          <button type="button" className={botao.forte} onClick={() => continuar(r)}>
            Continuar
          </button>
          <button type="button" className={botao.texto} onClick={() => descartar(r)}>
            Descartar
          </button>
        </section>
      ))}
      {rascunhos.length > 0 && <div className="h-5" />}

      {projetos.length > 0 && <SeuDia projetos={projetos} abrir={abrir} avancar={avancar} irParaProducao={irParaProducao} />}

      <Titulo primeiro={!projetos.length}>O que vamos imprimir?</Titulo>
      <p className="mt-1 text-tinta-suave">Escolha um modelo. O tamanho, as cores e os textos já vêm prontos.</p>
      <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3 md:gap-x-4 md:gap-y-6">
        {CARTOES.map((m) => (
          <li key={m.tipoId}>
            <button type="button" onClick={() => criar(m.dados, m.nome)} className="group block w-full cursor-pointer rounded-bloco text-left">
              <span className={`grid h-35 place-items-end justify-center overflow-hidden rounded-bloco pb-4 md:h-50 md:pb-6.5 ${balcao}`}>
                <Miniatura dados={m.dados} className={`h-27 transition-transform group-hover:-translate-y-1.5 md:h-39 ${sombra}`} />
              </span>
              <span className="mt-2.5 block text-[1.0625rem] leading-tight font-bold">{m.nome}</span>
              <span className="mt-0.5 block text-[0.9375rem] leading-snug text-tinta-suave">{m.descricao}</span>
            </button>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-xl font-bold">Outras peças</h2>
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        {OUTRAS.map((o) => (
          <button
            key={o.tipo}
            type="button"
            onClick={() => criar(dadosEmBranco(o.tipo), o.nome)}
            className="cursor-pointer rounded-bloco border border-linha bg-superficie px-4 py-3.5 text-left hover:border-marca"
          >
            <span className="block font-bold">{o.nome}</span>
            <span className="block text-sm text-tinta-suave">{o.detalhe}</span>
          </button>
        ))}
      </div>
    </main>
  )
}

/** O primeiro título da página é h1; com entregas em cima, este vira h2. */
function Titulo({ primeiro, children }: { primeiro: boolean; children: string }) {
  return primeiro ? <h1 className={estiloTitulo}>{children}</h1> : <h2 className="text-[1.625rem] leading-8 font-extrabold tracking-tight">{children}</h2>
}

function SeuDia({
  projetos,
  abrir,
  avancar,
  irParaProducao,
}: {
  projetos: Projeto[]
  abrir: (p: Projeto) => void
  avancar: (p: Projeto) => void
  irParaProducao: () => void
}) {
  const marcadas = projetos.filter((p) => p.etapa !== 'entregue' && p.prazo).sort((a, b) => a.prazo!.localeCompare(b.prazo!))
  const urgentes = marcadas.filter((p) => diasAte(p.prazo!) <= 1).length
  const proxima = marcadas.at(0)
  const contar = (...etapas: Projeto['etapa'][]) => projetos.filter((p) => etapas.includes(p.etapa)).length
  const numeros = [
    { n: contar('gerado', 'fila'), nome: 'para imprimir' },
    { n: contar('imprimindo'), nome: 'na impressora' },
    { n: contar('impresso', 'montado'), nome: 'em acabamento' },
  ]
  return (
    <section className="mb-11">
      <h1 className={estiloTitulo}>
        {urgentes === 1 ? 'Uma entrega pede atenção' : urgentes > 1 ? `${urgentes} entregas pedem atenção` : 'Seu dia está em ordem'}
      </h1>
      <div className="mt-5 grid grid-cols-3 gap-3 lg:grid-cols-[minmax(0,1fr)_repeat(3,8.25rem)]">
        <article className="col-span-3 flex gap-3.5 rounded-bloco bg-superficie p-3.5 shadow-md shadow-sombra/8 md:gap-5 md:p-4.5 lg:col-span-1">
          {proxima ? (
            <>
              <span className={`grid w-24 shrink-0 place-items-end justify-center rounded-lg py-3.5 md:w-32 ${balcao}`}>
                <Miniatura dados={proxima} className={`h-27 max-w-20 md:max-w-25 ${sombra}`} />
              </span>
              <div className="min-w-0">
                <p className={`text-sm ${diasAte(proxima.prazo!) < 0 ? 'font-semibold text-ruim' : 'text-tinta-suave'}`}>Entrega {textoPrazo(proxima.prazo!)}</p>
                <h2 className="text-xl leading-tight font-bold break-words">{proxima.nome}</h2>
                <p className="mt-0.5">
                  {proxima.cliente && `${proxima.cliente} · `}
                  {NOMES_ETAPAS[proxima.etapa].toLowerCase()}
                </p>
                <div className="mt-3.5 flex flex-wrap gap-2">
                  <button type="button" className={botao.forte} onClick={() => avancar(proxima)}>
                    {PROXIMO_PASSO[proxima.etapa]}
                  </button>
                  <button type="button" className={botao.texto} onClick={() => abrir(proxima)}>
                    Abrir peça
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="self-center">
              <h2 className="text-xl font-bold">Nenhuma entrega marcada</h2>
              <p className="mt-1 text-tinta-suave">Ao guardar uma peça, coloque a data de entrega para ela aparecer aqui.</p>
            </div>
          )}
        </article>
        {numeros.map((x) => (
          <button
            key={x.nome}
            type="button"
            onClick={irParaProducao}
            className="flex cursor-pointer flex-col justify-end rounded-bloco bg-fita p-3 text-left leading-tight hover:ring-2 hover:ring-marca md:p-4"
          >
            <span className="text-[2rem] leading-10 font-extrabold text-marca tabular-nums md:text-[2.5rem] md:leading-12">{x.n}</span>
            {x.nome}
          </button>
        ))}
      </div>
    </section>
  )
}
