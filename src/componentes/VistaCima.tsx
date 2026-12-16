import { dimensoes, NOMES_ELEMENTOS, type Formato, type NomeElemento } from '../geometria/editor.ts'
import type { Caixas } from '../geometria/layout.ts'

export type CirculoVista = { x: number; y: number; r: number; rotulo: string }

/** Vista de cima da placa com a caixa de cada elemento e os círculos do furo e do NFC. Y para cima, como na peça. */
export function VistaCima({ formato, caixas, circulos = [] }: { formato: Formato; caixas: Caixas; circulos?: CirculoVista[] }) {
  const { largura, altura } = dimensoes(formato)
  const folga = Math.max(largura, altura) * 0.05
  const raio = formato.tipo === 'circulo' ? largura / 2 : formato.raio
  const fonte = Math.max(largura, altura) * 0.035
  return (
    <svg
      viewBox={`${-largura / 2 - folga} ${-altura / 2 - folga} ${largura + 2 * folga} ${altura + 2 * folga}`}
      className="w-full rounded-md bg-slate-100"
      role="img"
      aria-label="Vista de cima da placa"
    >
      <rect x={-largura / 2} y={-altura / 2} width={largura} height={altura} rx={raio} fill="#fff" stroke="#64748b" strokeWidth={fonte * 0.15} />
      {circulos.map((c) => (
        <g key={c.rotulo}>
          <circle cx={c.x} cy={-c.y} r={c.r} fill="rgba(234, 88, 12, 0.1)" stroke="#ea580c" strokeWidth={fonte * 0.12} strokeDasharray={`${fonte * 0.3}`} />
          <text x={c.x} y={-c.y + c.r + fonte * 1.1} fontSize={fonte} fill="#9a3412" textAnchor="middle">
            {c.rotulo}
          </text>
        </g>
      ))}
      {(Object.entries(caixas) as [NomeElemento, [number, number, number, number]][]).filter(([nome]) => nome !== 'furo').map(([nome, [x0, y0, x1, y1]]) => (
        <g key={nome}>
          {/* O SVG tem Y para baixo: invertemos o Y para a vista bater com a peça. */}
          <rect
            x={x0}
            y={-y1}
            width={x1 - x0}
            height={y1 - y0}
            fill="rgba(37, 99, 235, 0.12)"
            stroke="#2563eb"
            strokeWidth={fonte * 0.12}
            strokeDasharray={`${fonte * 0.4}`}
          />
          <text x={x0 + fonte * 0.3} y={-y1 + fonte * 1.1} fontSize={fonte} fill="#1e3a8a">
            {NOMES_ELEMENTOS[nome]}
          </text>
        </g>
      ))}
    </svg>
  )
}
