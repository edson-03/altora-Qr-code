import { useState } from 'react'
import { atualizarProjeto, banco, criarProjeto, type ConfigProjeto, type Projeto } from '../dados/projetos.ts'

const estiloEntrada = 'w-full rounded-md border border-slate-300 bg-white px-3 py-2'

/**
 * Salvar a configuração atual como projeto. Sem projeto aberto: pede o nome e cria.
 * Com projeto aberto: salva as alterações nele ou cria um novo.
 */
export function SalvarProjeto({
  projeto,
  dados,
  aoSalvar,
}: {
  projeto: Projeto | null
  dados: ConfigProjeto
  aoSalvar: (p: Projeto) => void
}) {
  const [nome, setNome] = useState('')
  const [pedindoNome, setPedindoNome] = useState(!projeto)
  const [mensagem, setMensagem] = useState<{ erro: boolean; texto: string } | null>(null)

  const criar = async () => {
    if (!nome.trim()) {
      setMensagem({ erro: true, texto: 'Digite um nome para o projeto.' })
      return
    }
    try {
      const novo = await criarProjeto(banco, nome, dados)
      setNome('')
      setPedindoNome(false)
      setMensagem({ erro: false, texto: `Projeto "${novo.nome}" salvo.` })
      aoSalvar(novo)
    } catch (e) {
      setMensagem({ erro: true, texto: `Não consegui salvar: ${e instanceof Error ? e.message : e}. Tente de novo.` })
    }
  }

  const salvarAlteracoes = async () => {
    if (!projeto?.id) return
    try {
      await atualizarProjeto(banco, projeto.id, { config: dados.config })
      setMensagem({ erro: false, texto: 'Alterações salvas.' })
      aoSalvar({ ...projeto, ...dados } as Projeto)
    } catch (e) {
      setMensagem({ erro: true, texto: `Não consegui salvar: ${e instanceof Error ? e.message : e}. Tente de novo.` })
    }
  }

  return (
    <div className="rounded-md border border-slate-200 bg-white p-3">
      {projeto && <p className="text-sm">Projeto aberto: <strong>{projeto.nome}</strong></p>}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {projeto && (
          <button type="button" onClick={salvarAlteracoes} className="rounded-md bg-slate-900 px-4 py-2 text-white">
            Salvar alterações
          </button>
        )}
        {pedindoNome ? (
          <>
            <input
              className={`${estiloEntrada} max-w-xs`}
              placeholder="Nome do projeto"
              aria-label="Nome do projeto"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && criar()}
            />
            <button type="button" onClick={criar} className="rounded-md border border-slate-900 px-4 py-2">
              {projeto ? 'Salvar como novo' : 'Salvar projeto'}
            </button>
          </>
        ) : (
          <button type="button" onClick={() => setPedindoNome(true)} className="rounded-md border border-slate-900 px-4 py-2">
            Salvar como novo…
          </button>
        )}
      </div>
      {mensagem && (
        <p role={mensagem.erro ? 'alert' : 'status'} className={`mt-2 text-sm ${mensagem.erro ? 'text-red-700' : 'text-green-800'}`}>
          {mensagem.texto}
        </p>
      )}
    </div>
  )
}
