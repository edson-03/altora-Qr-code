import { useState } from 'react'
import { Aviso } from './componentes/Aviso.tsx'
import { Menu, type Tela } from './componentes/Menu.tsx'
import { useRecado } from './componentes/Recado.tsx'
import type { ConfigProjeto, Projeto } from './dados/projetos.ts'
import { apagarRascunho, lerRascunhos, salvarRascunho } from './dados/rascunhos.ts'
import { useProjetos } from './dados/useProjetos.ts'
import { edicaoDoProjeto, novaEdicao, type Edicao } from './pecas/edicao.ts'
import { dadosDoModelo, MODELOS } from './pecas/modelos.ts'
import { TelaConfiguracoes } from './telas/TelaConfiguracoes.tsx'
import { TelaCriar } from './telas/TelaCriar.tsx'
import { TelaDinamico } from './telas/TelaDinamico.tsx'
import { TelaInicio } from './telas/TelaInicio.tsx'
import { avancarEtapa, TelaProjetos } from './telas/TelaProjetos.tsx'

export default function App() {
  const [tela, setTela] = useState<Tela>('inicio')
  // Peça aberta no editor. Enquanto houver uma, ela ocupa o lugar da tela.
  const [aberta, setAberta] = useState<{ edicao: Edicao; ehRascunho: boolean } | null>(null)
  const [rascunhos, setRascunhos] = useState(lerRascunhos)
  const { projetos, erro } = useProjetos()
  const { avisar, caixa } = useRecado()

  const relerRascunhos = () => setRascunhos(lerRascunhos())
  const noTopo = () => {
    document.documentElement.scrollTop = 0
  }

  const irPara = (t: Tela) => {
    if (aberta && lerRascunhos().some((r) => r.id === aberta.edicao.id)) avisar('O que você não guardou virou rascunho e está no Início.')
    setAberta(null)
    setTela(t)
    relerRascunhos()
    noTopo()
  }
  const editar = (edicao: Edicao, ehRascunho = false) => {
    setAberta({ edicao, ehRascunho })
    noTopo()
  }
  const criar = (dados: ConfigProjeto, nome: string) => editar(novaEdicao(dados, nome))
  const abrir = (p: Projeto) => {
    const rascunho = lerRascunhos().find((r) => r.projetoId === p.id)
    if (!rascunho) return editar(edicaoDoProjeto(p))
    editar(rascunho, true)
    avisar('Abri com as alterações que você ainda não tinha guardado.')
  }
  /** Joga o rascunho fora, com volta. */
  const descartar = (r: Edicao) => {
    apagarRascunho(r.id)
    relerRascunhos()
    avisar(r.projetoId ? 'Alterações descartadas.' : 'Rascunho descartado.', () => {
      salvarRascunho(r)
      relerRascunhos()
    })
  }

  return (
    <div className="flex min-h-dvh items-start bg-fundo text-tinta">
      <Menu atual={aberta ? null : tela} emAndamento={projetos?.filter((p) => p.etapa !== 'entregue').length ?? 0} irPara={irPara} />
      <div className={`min-w-0 flex-1 ${aberta ? '' : 'max-md:pb-18'}`}>
        {erro && (
          <div className="p-4">
            <Aviso tipo="ruim">{erro}</Aviso>
          </div>
        )}
        {aberta ? (
          <TelaCriar
            key={aberta.edicao.id}
            inicial={aberta.edicao}
            ehRascunho={aberta.ehRascunho}
            avisar={avisar}
            aoCancelar={(edicao, pendente) => {
              setAberta(null)
              if (edicao.projetoId) setTela('producao')
              noTopo()
              if (pendente) descartar(edicao)
              else relerRascunhos()
            }}
          />
        ) : tela === 'inicio' ? (
          <TelaInicio
            projetos={projetos ?? []}
            rascunhos={rascunhos}
            criar={criar}
            abrir={abrir}
            avancar={(p) => avancarEtapa(p, avisar)}
            irParaProducao={() => irPara('producao')}
            continuar={(r) => editar(r, true)}
            descartar={descartar}
          />
        ) : tela === 'producao' ? (
          <TelaProjetos projetos={projetos} abrir={abrir} avisar={avisar} irParaInicio={() => irPara('inicio')} />
        ) : tela === 'dinamico' ? (
          <TelaDinamico
            criarPeca={(nome, link) => {
              const dados = dadosDoModelo(MODELOS[0])
              dados.config.conteudo = { tipoId: 'link', valores: { endereco: link } }
              editar(novaEdicao(dados, nome || MODELOS[0].nome))
            }}
          />
        ) : (
          <TelaConfiguracoes />
        )}
      </div>
      {caixa}
    </div>
  )
}
