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
import { gerarLink } from '../qr/link.ts'

const estiloEntrada = 'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2'
const botao = 'rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:opacity-40'

export function TelaDinamico() {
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
    <section className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">QR dinâmico</h2>
        <p className="mt-1 text-sm text-slate-600">
          O QR grava um link curto do seu serviço. Depois de imprimir, você troca o destino aqui sem refazer a peça. Cole o link
          curto no tipo "Link" das telas Criar, Placas ou Chaveiros.
        </p>
      </div>

      <div className="grid max-w-xl gap-3 rounded-md border border-slate-200 bg-white p-3">
        <h3 className="font-semibold">Conexão</h3>
        <label className="block">
          <span className="text-sm font-medium">Endereço do serviço</span>
          <input className={estiloEntrada} value={conexao.endereco} onChange={(e) => setConexao({ ...conexao, endereco: e.target.value })} />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Token de administração</span>
          <input
            type="password"
            autoComplete="off"
            className={estiloEntrada}
            value={conexao.token}
            onChange={(e) => setConexao({ ...conexao, token: e.target.value })}
          />
        </label>
        <p className="-mt-2 text-xs text-slate-500">O token fica guardado só até fechar esta aba.</p>
        <button type="button" disabled={ocupado} onClick={conectar} className="w-fit rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-40">
          Conectar
        </button>
      </div>

      {erro && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
          {erro}
        </p>
      )}
      {aviso && (
        <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-800">
          {aviso}
        </p>
      )}

      {codigos && (
        <>
          <div className="grid max-w-xl gap-3 rounded-md border border-slate-200 bg-white p-3">
            <h3 className="font-semibold">Novo código</h3>
            <label className="block">
              <span className="text-sm font-medium">Nome (para você reconhecer)</span>
              <input className={estiloEntrada} maxLength={60} value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} />
            </label>
            <label className="block">
              <span className="text-sm font-medium">Destino</span>
              <input className={estiloEntrada} value={novo.destino} onChange={(e) => setNovo({ ...novo, destino: e.target.value })} />
            </label>
            <button type="button" disabled={ocupado} onClick={criar} className="w-fit rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-40">
              Criar código
            </button>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold">Códigos ({codigos.length})</h3>
            {codigos.length === 0 && <p className="text-sm text-slate-600">Nenhum código ainda.</p>}
            {codigos.map((c) => (
              <ItemCodigo key={c.codigo} item={c} endereco={conexao.endereco} ocupado={ocupado} executar={executar} trocar={trocar} conexao={conexao} />
            ))}
          </div>
        </>
      )}
    </section>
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
}: {
  item: CodigoDinamico
  endereco: string
  conexao: { endereco: string; token: string }
  ocupado: boolean
  executar: Executar
  trocar: (c: CodigoDinamico) => void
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
    const r = await executar(lerLeituras(conexao, item.codigo))
    if (r) setLeituras(r)
  }

  const copiar = async () => {
    await navigator.clipboard.writeText(link)
    setCopiado(true)
  }

  return (
    <article className="space-y-2 rounded-md border border-slate-200 bg-white p-3" aria-label={`Código ${item.codigo}`}>
      <div className="flex flex-wrap items-center gap-2">
        <strong>{item.nome || item.codigo}</strong>
        <span className={`rounded px-2 py-0.5 text-xs ${item.ativo ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-700'}`}>
          {item.ativo ? 'Ligado' : 'Desligado'}
        </span>
        <span className="text-sm text-slate-600">{item.leituras} leitura(s)</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <code className="break-all text-sm">{link}</code>
        <button type="button" className={botao} onClick={copiar}>
          {copiado ? 'Copiado' : 'Copiar link'}
        </button>
      </div>
      <label className="block">
        <span className="text-sm font-medium">Destino</span>
        <input className={estiloEntrada} value={destino} onChange={(e) => setDestino(e.target.value)} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={botao} disabled={ocupado || destino === item.destino} onClick={salvarDestino}>
          Salvar destino
        </button>
        <button type="button" className={botao} disabled={ocupado} onClick={() => ligar(!item.ativo)}>
          {item.ativo ? 'Desligar' : 'Ligar'}
        </button>
        <button type="button" className={botao} disabled={ocupado} onClick={verLeituras}>
          Leituras dos últimos 30 dias
        </button>
      </div>
      {leituras &&
        (leituras.length === 0 ? (
          <p className="text-sm text-slate-600">Nenhuma leitura nos últimos 30 dias.</p>
        ) : (
          <ul className="text-sm">
            {leituras.map((l) => (
              <li key={l.dia}>
                {l.dia.split('-').reverse().join('/')}: {l.total}
              </li>
            ))}
          </ul>
        ))}
    </article>
  )
}
