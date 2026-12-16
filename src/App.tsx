import { useState } from 'react'
import { TelaConfiguracoes } from './telas/TelaConfiguracoes.tsx'
import { TelaCriar } from './telas/TelaCriar.tsx'
import { TelaPlacas } from './telas/TelaPlacas.tsx'
import { TelaVazia } from './telas/TelaVazia.tsx'

const telas = ['Criar', 'Placas', 'Chaveiros', 'Projetos', 'Configurações'] as const
type Tela = (typeof telas)[number]

export default function App() {
  const [atual, setAtual] = useState<Tela>('Criar')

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
                onClick={() => setAtual(t)}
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
          <TelaCriar />
        ) : atual === 'Placas' ? (
          <TelaPlacas />
        ) : atual === 'Configurações' ? (
          <TelaConfiguracoes />
        ) : (
          <TelaVazia titulo={atual} />
        )}
      </main>
    </div>
  )
}
