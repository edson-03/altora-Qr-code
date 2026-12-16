import { useState } from 'react'
import type { Projeto } from './dados/projetos.ts'
import { TelaChaveiros } from './telas/TelaChaveiros.tsx'
import { TelaConfiguracoes } from './telas/TelaConfiguracoes.tsx'
import { TelaCriar } from './telas/TelaCriar.tsx'
import { TelaDinamico } from './telas/TelaDinamico.tsx'
import { TelaPlacas } from './telas/TelaPlacas.tsx'
import { TelaProjetos } from './telas/TelaProjetos.tsx'
import { TelaVazia } from './telas/TelaVazia.tsx'

const telas = ['Criar', 'Placas', 'Chaveiros', 'Projetos', 'QR dinâmico', 'Configurações'] as const
type Tela = (typeof telas)[number]

export default function App() {
  const [atual, setAtual] = useState<Tela>('Criar')
  // Projeto carregado nas telas Criar ou Placas. A sessão muda ao abrir um projeto ou usar o menu, e recria a tela.
  const [projeto, setProjeto] = useState<Projeto | null>(null)
  const [sessao, setSessao] = useState(0)

  const irPara = (t: Tela) => {
    setAtual(t)
    setProjeto(null)
    setSessao((s) => s + 1)
  }
  const abrir = (p: Projeto) => {
    setProjeto(p)
    setAtual(p.tipo === 'placa' ? 'Placas' : p.tipo === 'chaveiro' ? 'Chaveiros' : 'Criar')
    setSessao((s) => s + 1)
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-3">
          <h1 className="text-lg font-bold">Gerador de placas QR 3D</h1>
          <nav className="mt-2 flex gap-1 overflow-x-auto">
            {telas.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => irPara(t)}
                aria-current={t === atual ? 'page' : undefined}
                className={`whitespace-nowrap rounded-md px-3 py-2 text-sm ${
                  t === atual ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'
                }`}
              >
                {t}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        {atual === 'Criar' ? (
          <TelaCriar key={sessao} projeto={projeto?.tipo === 'plaquinha' ? projeto : null} aoSalvar={setProjeto} />
        ) : atual === 'Placas' ? (
          <TelaPlacas key={sessao} projeto={projeto?.tipo === 'placa' ? projeto : null} aoSalvar={setProjeto} />
        ) : atual === 'Chaveiros' ? (
          <TelaChaveiros key={sessao} projeto={projeto?.tipo === 'chaveiro' ? projeto : null} aoSalvar={setProjeto} />
        ) : atual === 'Projetos' ? (
          <TelaProjetos abrir={abrir} />
        ) : atual === 'QR dinâmico' ? (
          <TelaDinamico />
        ) : atual === 'Configurações' ? (
          <TelaConfiguracoes />
        ) : (
          <TelaVazia titulo={atual} />
        )}
      </main>
    </div>
  )
}
