import { useState } from 'react'
import {
  alterarCodigo,
  criarCodigo,
  lerConexao,
  lerLeituras,
  linkCurto,
  listarCodigos,
  salvarConexao,
  type CodigoDinamico,
  type LeituraDia,
} from '../dados/dinamico.ts'
import { Aviso } from '../componentes/Aviso.tsx'
import { botao, estiloPagina, estiloPainel, estiloTitulo } from '../componentes/estilos.ts'
import { CampoTexto } from '../componentes/Formulario.tsx'
import { Leituras } from '../componentes/Leituras.tsx'
import { gerarLink } from '../qr/link.ts'

/** `criarPeca`: abre uma placa nova com o link curto já preenchido. */
export function TelaDinamico({ criarPeca }: { criarPeca: (nome: string, link: string) => void }) {
  const [conexao, setConexao] = useState(lerConexao)
  const [codigos, setCodigos] = useState<CodigoDinamico[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [novo, setNovo] = useState({ nome: '', destino: '' })

  /** Roda um pedido mostrando erro ou aviso; devolve os dados se deu certo. */
  const executar = async <T,>(pedido: Promise<{ ok: true; dados: T } | { ok: false; erro: string }>, sucesso?: string) => {
    setOcupado(true)
    setErro(null)
    setAviso(null)
    const r = await pedido
    setOcupado(false)
    if (!r.ok) {
      setErro(r.erro)
      return null
    }
    if (sucesso) setAviso(sucesso)
    return r.dados
  }

  const conectar = async () => {
    salvarConexao(conexao)
    const lista = await executar(listarCodigos(conexao))
    if (lista) setCodigos(lista)
  }

  const criar = async () => {
    const destino = gerarLink(novo.destino)
    if (!destino.ok) {
      setErro(destino.erro)
      return
    }
    const criado = await executar(criarCodigo(conexao, novo.nome.trim(), destino.texto), 'Código criado.')
    if (criado) {
      setCodigos((cs) => [criado, ...(cs ?? [])])
      setNovo({ nome: '', destino: '' })
    }
  }

  const trocar = (atualizado: CodigoDinamico) =>
    setCodigos((cs) => cs?.map((c) => (c.codigo === atualizado.codigo ? { ...c, ...atualizado } : c)) ?? null)

  return (
    <main className={estiloPagina}>
      <h1 className={estiloTitulo}>QR dinâmico</h1>
      <p className="mt-1.5 max-w-[62ch] text-tinta-suave">
        O QR guarda um link curto do seu serviço. Depois de imprimir, você troca o destino aqui, sem refazer a peça.
      </p>

      <div className="mt-5 max-w-3xl space-y-5">
        {!codigos ? (
          <section className={`${estiloPainel} space-y-4`}>
            <h2 className="text-xl font-bold">Conectar ao serviço</h2>
            <CampoTexto rotulo="Endereço do serviço" valor={conexao.endereco} mudar={(endereco) => setConexao({ ...conexao, endereco })} />
            <CampoTexto
              rotulo="Token de administração"
              tipo="password"
              valor={conexao.token}
              mudar={(token) => setConexao({ ...conexao, token })}
              ajuda="Fica guardado só até fechar esta aba."
            />
            <button type="button" disabled={ocupado} onClick={conectar} className={botao.principal}>
              Conectar
            </button>
          </section>
        ) : (
          <section className={`${estiloPainel} space-y-4`}>
            <h2 className="text-xl font-bold">Novo código</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <CampoTexto rotulo="Nome (para você reconhecer)" maximo={60} valor={novo.nome} mudar={(nome) => setNovo({ ...novo, nome })} />
              <CampoTexto rotulo="Destino" dica="meusite.com.br" valor={novo.destino} mudar={(destino) => setNovo({ ...novo, destino })} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" disabled={ocupado} onClick={criar} className={botao.principal}>
                Criar código
              </button>
              <button
                type="button"
                className={botao.texto}
                onClick={() => {
                  setCodigos(null)
                  setErro(null)
                  setAviso(null)
                }}
              >
                Trocar conexão
              </button>
            </div>
          </section>
        )}

        {erro && <Aviso tipo="ruim">{erro}</Aviso>}
        {aviso && <Aviso tipo="bom">{aviso}</Aviso>}

        {codigos && (
          <>
            <h2 className="pt-3 text-xl font-bold">Códigos ({codigos.length})</h2>
            {codigos.length === 0 && <p className="text-tinta-suave">Nenhum código ainda.</p>}
            {codigos.map((c) => (
              <ItemCodigo
                key={c.codigo}
                item={c}
                endereco={conexao.endereco}
                ocupado={ocupado}
                executar={executar}
                trocar={trocar}
                conexao={conexao}
                criarPeca={criarPeca}
              />
            ))}
          </>
        )}
      </div>
    </main>
  )
}

type Executar = <T>(pedido: Promise<{ ok: true; dados: T } | { ok: false; erro: string }>, sucesso?: string) => Promise<T | null>

function ItemCodigo({
  item,
  endereco,
  conexao,
  ocupado,
  executar,
  trocar,
  criarPeca,
}: {
  item: CodigoDinamico
  endereco: string
  conexao: { endereco: string; token: string }
  ocupado: boolean
  executar: Executar
  trocar: (c: CodigoDinamico) => void
  criarPeca: (nome: string, link: string) => void
}) {
  const [destino, setDestino] = useState(item.destino)
  const [leituras, setLeituras] = useState<LeituraDia[] | null>(null)
  const [copiado, setCopiado] = useState(false)
  const link = linkCurto(endereco, item.codigo)

  const salvarDestino = async () => {
    const v = gerarLink(destino)
    if (!v.ok) {
      await executar(Promise.resolve({ ok: false as const, erro: v.erro }))
      return
    }
    const r = await executar(alterarCodigo(conexao, item.codigo, { destino: v.texto }), `Destino de "${item.nome || item.codigo}" trocado.`)
    if (r) {
      trocar(r)
      setDestino(r.destino)
    }
  }

  const ligar = async (ativo: boolean) => {
    const r = await executar(alterarCodigo(conexao, item.codigo, { ativo }), ativo ? 'Código ligado.' : 'Código desligado.')
    if (r) trocar(r)
  }

  const verLeituras = async () => {
    if (leituras) return setLeituras(null)
    const r = await executar(lerLeituras(conexao, item.codigo))
    if (r) setLeituras(r)
  }

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopiado(true)
    } catch {
      await executar(Promise.resolve({ ok: false as const, erro: 'O navegador não deixou copiar. Selecione o link e copie com Ctrl+C.' }))
    }
  }

  return (
    <article className={`${estiloPainel} space-y-4`} aria-label={`Código ${item.codigo}`}>
      <div className="flex flex-wrap items-center gap-2.5">
        <h3 className="text-lg font-bold">{item.nome || item.codigo}</h3>
        <span
          className={`rounded-controle border px-2 py-0.5 text-sm font-semibold ${item.ativo ? 'border-transparent bg-bom-fundo text-bom' : 'border-contorno bg-fundo text-tinta-suave'}`}
        >
          {item.ativo ? 'Ligado' : 'Desligado'}
        </span>
        <span className="ml-auto text-tinta-suave">
          {item.leituras} {item.leituras === 1 ? 'leitura' : 'leituras'}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <code className="font-mono text-sm break-all">{link}</code>
        <button type="button" className={botao.secundario} onClick={copiar}>
          {copiado ? 'Copiado' : 'Copiar link'}
        </button>
      </div>
      <div className="grid items-end gap-2 md:grid-cols-[minmax(0,1fr)_auto]">
        <CampoTexto rotulo="Destino" valor={destino} mudar={setDestino} />
        <button type="button" className={`${botao.secundario} min-h-12`} disabled={ocupado || destino === item.destino} onClick={salvarDestino}>
          Salvar destino
        </button>
      </div>
      {leituras && <Leituras leituras={leituras} />}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={botao.forte} onClick={() => criarPeca(item.nome, link)}>
          Criar peça com este link
        </button>
        <button type="button" className={botao.secundario} disabled={ocupado} onClick={() => ligar(!item.ativo)}>
          {item.ativo ? 'Desligar' : 'Ligar'}
        </button>
        <button type="button" className={botao.secundario} disabled={ocupado} onClick={verLeituras}>
          {leituras ? 'Esconder leituras' : 'Leituras dos últimos 30 dias'}
        </button>
      </div>
    </article>
  )
}
