import type { LeituraDia } from '../dados/dinamico.ts'

const DIA = 86_400_000
const curto = (dia: string) => dia.split('-').reverse().slice(0, 2).join('/')

/** Os últimos 30 dias, com zero nos dias sem leitura. O serviço conta os dias em UTC. */
function trintaDias(leituras: LeituraDia[], hoje: number): LeituraDia[] {
  const totais = new Map(leituras.map((l) => [l.dia, l.total]))
  return Array.from({ length: 30 }, (_, i) => {
    const dia = new Date(hoje - (29 - i) * DIA).toISOString().slice(0, 10)
    return { dia, total: totais.get(dia) ?? 0 }
  })
}

/** Leituras por dia em barras, com os números em texto logo abaixo. */
export function Leituras({ leituras, hoje = Date.now() }: { leituras: LeituraDia[]; hoje?: number }) {
  if (!leituras.length) return <p className="text-sm text-tinta-suave">Nenhuma leitura nos últimos 30 dias.</p>
  const dias = trintaDias(leituras, hoje)
  const maior = leituras.reduce((a, b) => (b.total > a.total ? b : a))
  return (
    <div className="space-y-1.5 text-sm">
      <div className="flex h-16 items-end gap-0.5 border-b border-contorno" aria-hidden="true">
        {dias.map((d) => (
          <span
            key={d.dia}
            title={`${curto(d.dia)}: ${d.total}`}
            className="flex-1 rounded-t-marca bg-marca"
            style={{ height: `${(d.total / maior.total) * 100}%` }}
          />
        ))}
      </div>
      <div className="flex justify-between gap-3 text-tinta-suave">
        <span>{curto(dias[0].dia)}</span>
        <span>
          maior dia: {maior.total}, em {curto(maior.dia)}
        </span>
        <span>{curto(dias[29].dia)}</span>
      </div>
      <details>
        <summary className="min-h-alvo w-fit cursor-pointer py-2.5 font-semibold text-marca">Ver os números</summary>
        <ul className="columns-2 gap-6 font-mono tabular-nums md:columns-4">
          {leituras.map((l) => (
            <li key={l.dia}>
              {l.dia.split('-').reverse().join('/')}: {l.total}
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}
