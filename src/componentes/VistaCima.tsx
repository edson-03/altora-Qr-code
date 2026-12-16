import { useId } from 'react'
import type { ConfigProjeto } from '../dados/projetos.ts'
import { NOMES_ELEMENTOS, type NomeElemento } from '../geometria/editor.ts'
import type { Caixa } from '../geometria/layout.ts'
import { contornoDe } from '../pecas/contorno.ts'
import { configDe } from '../pecas/modelos.ts'
import type { Gerada } from '../pecas/usePecaGerada.ts'

const mm = (n: number) => `${String(Math.round(n * 100) / 100).replace('.', ',')} mm`

/** Vista de cima da peça com a caixa de cada elemento, o furo e o chip NFC. Y para cima, como na peça. */
export function VistaCima({ dados, gerada }: { dados: ConfigProjeto; gerada: Gerada | null }) {
  const malha = useId()
  const { largura, altura, sobra, caminho } = contornoDe(dados)
  const c = configDe(dados)

  const caixas: [string, Caixa][] = c
    ? (Object.entries(gerada?.caixas ?? {}) as [NomeElemento, Caixa][])
        .filter(([nome]) => nome !== 'furo')
        .map(([nome, caixa]) => [dados.tipo === 'chaveiro' && nome === 'titulo' ? 'Nome' : NOMES_ELEMENTOS[nome], caixa])
    : [['QR', [-largura / 2, altura / 2 - largura, largura / 2, altura / 2]]]
  const circulos =
    c && dados.tipo === 'placa'
      ? [
          ...(c.furo.ativo ? [{ ...c.furo, r: c.furo.diametro / 2, rotulo: 'Furo' }] : []),
          ...(c.nfc.ativo ? [{ ...c.nfc, r: (c.nfc.diametro + c.nfc.folga) / 2, rotulo: 'NFC (interno)' }] : []),
        ]
      : []

  const [x0, y0] = [-largura / 2 - sobra.esquerda, -altura / 2 - sobra.topo]
  const [total, totalY] = [largura + sobra.esquerda, altura + sobra.topo]
  const u = Math.max(total, totalY * 1.2) / 100 // unidade de desenho: traço e letra
  const fonte = u * 3.6
  const folga = fonte * 3
  const traco = u * 0.35
  return (
    <svg
      viewBox={`${x0 - folga} ${y0 - folga} ${total + 2 * folga} ${totalY + 2 * folga}`}
      className="size-full overflow-visible"
      role="img"
      aria-label="Vista de cima da peça"
    >
      <defs>
        <pattern id={malha} width={10} height={10} patternUnits="userSpaceOnUse">
          <path d="M0 0H10M0 0V10" className="stroke-mesa-malha" strokeWidth={traco} />
        </pattern>
      </defs>
      <rect x={-2000} y={-2000} width={4000} height={4000} fill={`url(#${malha})`} />
      <path d={caminho} className="fill-white stroke-realce" strokeWidth={traco * 1.8} />
      <g className="fill-sobre-mesa font-mono" fontSize={fonte}>
        <text x={x0 + total / 2} y={altura / 2 + fonte * 1.6} textAnchor="middle">
          {mm(total)}
        </text>
        <text transform={`translate(${x0 - fonte * 0.8} ${y0 + totalY / 2}) rotate(-90)`} textAnchor="middle">
          {mm(totalY)}
        </text>
      </g>
      {caixas.map(([nome, [a, b, d, e]]) => (
        <g key={nome}>
          {/* O SVG tem Y para baixo: invertemos o Y para a vista bater com a peça. */}
          <rect
            x={a}
            y={-e}
            width={d - a}
            height={e - b}
            className="fill-guia-elemento/10 stroke-guia-elemento"
            strokeWidth={traco}
            strokeDasharray={`${traco * 3.5} ${traco * 2.5}`}
          />
          {/* Em caixa baixa, o nome fica no meio da altura; nas outras, no canto de cima. */}
          <text
            x={a + fonte * 0.4}
            y={e - b < fonte * 1.8 ? -(b + e) / 2 + fonte * 0.35 : -e + fonte * 1.2}
            fontSize={fonte}
            className="fill-guia-elemento font-semibold"
          >
            {nome}
          </text>
        </g>
      ))}
      {circulos.map((f) => (
        <g key={f.rotulo}>
          <circle cx={f.x} cy={-f.y} r={f.r} className="fill-guia-furo/10 stroke-guia-furo" strokeWidth={traco} strokeDasharray={`${traco * 2.5} ${traco * 2}`} />
          <text x={f.x} y={-f.y + f.r + fonte * 1.1} fontSize={fonte} className="fill-guia-furo font-semibold" textAnchor="middle">
            {f.rotulo}
          </text>
        </g>
      ))}
    </svg>
  )
}
