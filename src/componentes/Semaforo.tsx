import { semaforo } from '../geometria/medidas.ts'

/** Faixa mostrada na escala, em mm. Fora dela, a marca para na ponta. */
const ESCALA = { de: 0.3, ate: 1.5 }
const posicao = (modulo: number) => Math.min(98, Math.max(2, ((modulo - ESCALA.de) / (ESCALA.ate - ESCALA.de)) * 100))

const visual = {
  verde: { texto: 'Bom para imprimir', cor: 'text-bom', icone: 'M4 10.5l4 4 8-9' },
  amarelo: { texto: 'Pode falhar na leitura', cor: 'text-atencao', icone: 'M10 2l9 16H1zM10 7.5v5M10 14v2' },
  vermelho: { texto: 'Pequeno demais', cor: 'text-ruim', icone: 'M6.5 2h7L18 6.5v7L13.5 18h-7L2 13.5v-7zM7 7l6 6M13 7l-6 6' },
}

/** Tamanho do módulo do QR com a escala de leitura. Só avisa; não bloqueia o download. */
export function Semaforo({ modulo, ajuste, detalhe }: { modulo: number; ajuste: 'a largura' | 'o QR'; detalhe?: string }) {
  const estado = semaforo(modulo)
  const { texto, cor, icone } = visual[estado]
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <span className="text-sm font-semibold">Módulo do QR</span>
        <span className={`flex items-center gap-2 font-semibold ${cor}`}>
          <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden="true">
            <path d={icone} />
          </svg>
          {texto}
        </span>
      </div>
      <p>
        <strong className="font-mono text-2xl font-semibold tabular-nums">{modulo.toFixed(2).replace('.', ',')} mm</strong>
        {detalhe && <span className="ml-2 text-sm text-tinta-suave">{detalhe}</span>}
      </p>
      <div aria-hidden="true">
        {/* As colunas seguem os limites de semaforo(): 0,70 e 0,90 mm. */}
        <div className="relative mt-2 grid h-3.5 grid-cols-[4fr_2fr_6fr] gap-0.5">
          <span className="rounded-marca border border-ruim bg-ruim-fundo" />
          <span className="rounded-marca border border-atencao bg-atencao-fundo" />
          <span className="rounded-marca border border-bom bg-bom-fundo" />
          <span
            className="absolute -top-1 h-5.5 w-1.5 -translate-x-1/2 rounded-marca bg-tinta ring-2 ring-superficie"
            style={{ left: `${posicao(modulo)}%` }}
          />
        </div>
        <div className="relative mt-1 h-5 font-mono text-sm text-tinta-suave">
          <span className="absolute -translate-x-1/2" style={{ left: `${posicao(0.7)}%` }}>
            0,70
          </span>
          <span className="absolute -translate-x-1/2" style={{ left: `${posicao(0.9)}%` }}>
            0,90
          </span>
        </div>
      </div>
      {estado === 'amarelo' && <p className="mt-1 text-sm">Aumente {ajuste} se puder.</p>}
      {estado === 'vermelho' && <p className="mt-1 text-sm">Aumente {ajuste} ou encurte o conteúdo.</p>}
    </div>
  )
}
