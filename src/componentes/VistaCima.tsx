import { dimensoes, NOMES_ELEMENTOS, type Formato, type NomeElemento } from '../geometria/editor.ts'
import type { Caixas } from '../geometria/layout.ts'

/** Vista de cima da placa com a caixa de cada elemento. Y para cima, como na peça. */
export function VistaCima({ formato, caixas }: { formato: Formato; caixas: Caixas }) {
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
      {(Object.entries(caixas) as [NomeElemento, [number, number, number, number]][]).map(([nome, [x0, y0, x1, y1]]) => (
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
