import '@fontsource/roboto/latin-700.css'
import { useId, type ReactNode } from 'react'
import type { ConfigProjeto } from '../dados/projetos.ts'
import type { IconeLido } from '../geometria/svg.ts'
import { configAjustada, contornoDe, LETRA_PLAQUINHA, type Contorno } from '../pecas/contorno.ts'
import { configDe, coresDe } from '../pecas/modelos.ts'
import { parametrosDe } from '../pecas/usePecaGerada.ts'
import type { MatrizQR } from '../qr/matriz.ts'

/** Altura das maiúsculas e largura média das letras da Roboto Bold, em relação ao corpo. */
const CAIXA_ALTA = 0.711
const LARGURA_LETRA = 0.56

type Desenho = Contorno & { relevos: ReactNode; qr: boolean }

function CaminhoQR({ matriz, x, y, lado, cor }: { matriz: MatrizQR; x: number; y: number; lado: number; cor: string }) {
  let d = ''
  matriz.modulos.forEach((linha, j) =>
    linha.forEach((escuro, i) => {
      if (escuro) d += `M${i} ${j}h1.02v1.02h-1.02z`
    }),
  )
  const k = lado / matriz.lado
  return <path d={d} fill={cor} transform={`translate(${x - lado / 2} ${y - lado / 2}) scale(${k})`} />
}

/** Texto em Roboto Bold, a mesma fonte do relevo. `y` é o meio da altura das maiúsculas. */
function Texto({ texto, x, y, altura, max, cor }: { texto: string; x: number; y: number; altura: number; max?: number; cor: string }) {
  const largura = (texto.length * LARGURA_LETRA * altura) / CAIXA_ALTA
  const h = max && largura > max ? (altura * max) / largura : altura
  return (
    <text x={x} y={y + h / 2} fontSize={h / CAIXA_ALTA} textAnchor="middle" fontFamily="Roboto, sans-serif" fontWeight={700} fill={cor}>
      {texto}
    </text>
  )
}

function desenhar(d: ConfigProjeto, matriz: MatrizQR, icone: IconeLido | null, nome: string): Desenho {
  const cores = coresDe(d)
  const contorno = contornoDe(d)
  const c = configAjustada(d)
  if (!c) {
    const { largura, altura } = contorno
    const texto = parametrosDe(d as Extract<ConfigProjeto, { tipo: 'plaquinha' }>).texto.trim()
    const letra = largura * LETRA_PLAQUINHA
    return {
      ...contorno,
      qr: true,
      relevos: (
        <>
          <CaminhoQR matriz={matriz} x={0} y={(largura - altura) / 2} lado={largura} cor={cores[1]} />
          {texto && <Texto texto={texto} x={0} y={altura / 2 - 1.1 * letra} altura={letra} max={largura * 0.78} cor={cores[1]} />}
        </>
      ),
    }
  }

  const titulo = d.tipo === 'chaveiro' ? nome : c.titulo.texto
  const k = icone ? c.icone.largura / icone.largura : 0
  return {
    ...contorno,
    qr: c.qr.ativo,
    relevos: (
      <>
        {c.qr.ativo && <CaminhoQR matriz={matriz} x={c.qr.x} y={-c.qr.y} lado={c.qr.tamanho} cor={cores[c.qr.cor]} />}
        {c.titulo.ativo && titulo && (
          <Texto texto={titulo} x={c.titulo.x} y={-c.titulo.y} altura={c.titulo.altura} max={c.titulo.larguraMax} cor={cores[c.titulo.cor]} />
        )}
        {c.subtitulo.ativo && c.subtitulo.texto && (
          <Texto texto={c.subtitulo.texto} x={c.subtitulo.x} y={-c.subtitulo.y} altura={c.subtitulo.altura} cor={cores[c.subtitulo.cor]} />
        )}
        {c.icone.ativo && icone && (
          <path
            d={icone.contornos.map((ct) => `M${ct.map(([x, y]) => `${x} ${icone.altura - y}`).join('L')}z`).join('')}
            fill={cores[c.icone.cor]}
            transform={`translate(${c.icone.x - c.icone.largura / 2} ${-c.icone.y - (icone.altura * k) / 2}) scale(${k})`}
          />
        )}
      </>
    ),
  }
}

type Peca = { dados: ConfigProjeto; matriz: MatrizQR; icone?: IconeLido | null; nome?: string }

/** A peça vista de frente, para miniaturas e modelos. */
export function PecaPlana({ dados, matriz, icone = null, nome = 'Nome', className }: Peca & { className?: string }) {
  const p = desenhar(dados, matriz, icone, nome)
  const { esquerda, topo } = p.sobra
  return (
    <svg
      viewBox={`${-p.largura / 2 - esquerda - 1} ${-p.altura / 2 - topo - 1} ${p.largura + esquerda + 2} ${p.altura + topo + 2}`}
      className={className}
      aria-hidden="true"
    >
      <path d={p.caminho} fill={coresDe(dados)[0]} />
      {p.relevos}
    </svg>
  )
}

/** A peça em pé no balcão, com um celular de 72 × 150 mm na mesma escala. Só ilustração. */
export function PecaEmUso({ dados, matriz, icone = null }: Peca) {
  const id = useId()
  const p = desenhar(dados, matriz, icone, '')
  const base = coresDe(dados)[0]
  const k = Math.min(2.55, 300 / p.largura, 370 / p.altura)
  const [X, Y] = [285, 468]
  const w = p.largura * k
  const lado = dados.tipo === 'plaquinha' ? 7 : 10
  const pe = configDe(dados)?.suporte.ativo
  const sombreada = (pct: number) => `color-mix(in srgb, ${base} ${pct}%, var(--color-sombra))`
  return (
    <svg viewBox="0 0 720 600" className="size-full overflow-visible" role="img" aria-label="A peça em uso, ao lado de um celular na mesma escala">
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor="var(--color-sombra)" stopOpacity={0.5} />
          <stop offset="1" stopColor="var(--color-sombra)" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={-2000} y={-2000} width={5000} height={2402} className="fill-parede" />
      <rect x={-2000} y={402} width={5000} height={3000} className="fill-balcao" />
      <ellipse cx={X + 20} cy={Y + 6} rx={w * 0.72 + 20} ry={17} fill={`url(#${id})`} />
      <ellipse cx={545} cy={450} rx={135} ry={15} fill={`url(#${id})`} />
      <g transform={`translate(545 446) skewY(4) scale(${k / 2.55})`}>
        <rect x={-90} y={-382} width={184} height={382} rx={24} fill="#0d0d10" />
        <rect x={-96} y={-382} width={184} height={382} rx={24} fill="#26262b" />
        <rect x={-88} y={-374} width={168} height={366} rx={18} fill="#f4f4f6" />
        {p.qr && (
          <>
            <g transform="translate(-4 -190)">
              <path d="M-56-36v-20h20M36-56h20v20M56 36v20h-20M-36 56h-20v-20" fill="none" stroke="#26262b" strokeWidth={5} strokeLinecap="round" />
              <CaminhoQR matriz={matriz} x={0} y={0} lado={84} cor="#26262b" />
            </g>
            <rect x={-64} y={-94} width={120} height={34} rx={17} className="fill-acao" />
            <text x={-4} y={-71} textAnchor="middle" fontSize={17} fontWeight={700} fill="#fff">
              Abrir
            </text>
          </>
        )}
      </g>
      <g transform={`translate(${X} ${Y}) skewY(-4)`}>
        <path d={p.caminho} fill={sombreada(62)} transform={`translate(${lado} ${lado * 0.2 - (p.altura * k) / 2}) scale(${k})`} />
        <g transform={`translate(0 ${(-p.altura * k) / 2}) scale(${k})`}>
          <path d={p.caminho} fill={base} />
          {p.relevos}
        </g>
        {pe && (
          <>
            <rect x={-w * 0.3 + lado} y={-13} width={w * 0.6} height={25} rx={4} fill={sombreada(55)} />
            <rect x={-w * 0.3} y={-12} width={w * 0.6} height={25} rx={4} fill={sombreada(93)} />
          </>
        )}
      </g>
    </svg>
  )
}
