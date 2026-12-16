import { useId, type ReactNode } from 'react'
import type { IndiceCor } from '../geometria/editor.ts'
import { CampoNumero } from './CampoNumero.tsx'
import { estiloEntrada, estiloOpcao } from './estilos.ts'

/** Pedaços de formulário usados no editor e nas outras telas. */

export function CampoTexto({
  rotulo,
  valor,
  mudar,
  dica,
  ajuda,
  linhas,
  grande,
  tipo = 'text',
  maximo,
}: {
  rotulo: string
  valor: string
  mudar: (v: string) => void
  dica?: string
  ajuda?: ReactNode
  /** Com linhas, vira uma caixa de texto. */
  linhas?: number
  grande?: boolean
  tipo?: 'text' | 'password' | 'date'
  maximo?: number
}) {
  const id = useId()
  const comum = { id, value: valor, placeholder: dica, maxLength: maximo, 'aria-describedby': ajuda ? `${id}-ajuda` : undefined }
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-[0.9375rem] font-semibold">
        {rotulo}
      </label>
      {linhas ? (
        <textarea {...comum} rows={linhas} className={estiloEntrada} onChange={(e) => mudar(e.target.value)} />
      ) : (
        <input
          {...comum}
          type={tipo}
          autoComplete="off"
          className={`${estiloEntrada} ${grande ? 'min-h-14 text-lg' : ''}`}
          onChange={(e) => mudar(e.target.value)}
        />
      )}
      {ajuda && (
        <p id={`${id}-ajuda`} className="mt-1 text-sm text-tinta-suave">
          {ajuda}
        </p>
      )}
    </div>
  )
}

/** Bloco que abre e fecha, com o valor atual no título. */
export function Bloco({ titulo, resumo, aberto, children }: { titulo: string; resumo?: string; aberto?: boolean; children: ReactNode }) {
  return (
    <details open={aberto} className="group border-t border-linha">
      <summary className="flex min-h-13 cursor-pointer list-none items-center gap-3 font-semibold text-marca [&::-webkit-details-marker]:hidden">
        {titulo}
        <span className="ml-auto truncate text-sm font-normal text-tinta-suave">{resumo}</span>
        <svg viewBox="0 0 16 16" className="size-4 shrink-0" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path d="M2 8h12" />
          <path d="M8 2v12" className="group-open:hidden" />
        </svg>
      </summary>
      <div className="space-y-4 pt-1 pb-5">{children}</div>
    </details>
  )
}

export function Ativo({ valor, mudar, rotulo, detalhe }: { valor: boolean; mudar: (v: boolean) => void; rotulo: string; detalhe?: string }) {
  const id = useId()
  return (
    <div className="flex min-h-12 items-center gap-3">
      <input id={id} type="checkbox" className="size-5.5 shrink-0 cursor-pointer accent-marca" checked={valor} onChange={(e) => mudar(e.target.checked)} aria-describedby={detalhe ? `${id}-d` : undefined} />
      <span className="flex-1">
        <label htmlFor={id} className="block cursor-pointer">
          {rotulo}
        </label>
        {detalhe && (
          <span id={`${id}-d`} className="block text-sm leading-tight text-tinta-suave">
            {detalhe}
          </span>
        )}
      </span>
    </div>
  )
}

/** Botões de escolha única em grade. */
export function Opcoes<T extends string | number>({
  rotulo,
  nota,
  opcoes,
  valor,
  mudar,
  colunas = 3,
}: {
  rotulo: string
  nota?: string
  opcoes: { valor: T; nome: string; detalhe?: string; amostra?: ReactNode }[]
  valor: T | null
  mudar: (v: T) => void
  colunas?: 2 | 3
}) {
  const id = useId()
  return (
    <div role="group" aria-labelledby={id}>
      <p className="mb-1.5 text-[0.9375rem] font-semibold">
        <span id={id}>{rotulo}</span>
        {nota && <span className="ml-2 font-normal text-tinta-suave">{nota}</span>}
      </p>
      <div className={`grid gap-2 ${colunas === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
        {opcoes.map((o) => (
          <button
            key={o.valor}
            type="button"
            aria-pressed={o.valor === valor}
            onClick={() => mudar(o.valor)}
            className={`${estiloOpcao} ${o.amostra ? 'flex items-center gap-2.5 text-left text-[0.9375rem] leading-tight' : ''}`}
          >
            {o.amostra}
            <span>
              {o.nome}
              {o.detalhe && <span className="block text-sm leading-tight font-normal text-tinta-suave">{o.detalhe}</span>}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function Posicao({ elem, mudar }: { elem: { x: number; y: number }; mudar: (p: { x?: number; y?: number }) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <CampoNumero rotulo="Posição X (mm)" valor={elem.x} mudar={(x) => mudar({ x })} />
      <CampoNumero rotulo="Posição Y (mm)" valor={elem.y} mudar={(y) => mudar({ y })} />
    </div>
  )
}

/** Escolha entre as cores da peça, com amostra e número. */
export function EscolhaCor({ cores, valor, mudar }: { cores: string[]; valor: IndiceCor; mudar: (c: IndiceCor) => void }) {
  const grupo = useId()
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 text-[0.9375rem] font-semibold">Cor</legend>
      <div className="flex flex-wrap gap-2">
        {cores.map((cor, i) => (
          <label
            key={i}
            className="relative flex min-h-alvo cursor-pointer items-center gap-2 rounded-lg border border-contorno bg-superficie py-1 pr-3 pl-2 has-checked:border-marca has-checked:bg-fita has-checked:font-bold has-checked:ring-1 has-checked:ring-marca has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-marca"
          >
            <input
              type="radio"
              name={grupo}
              checked={valor === i}
              onChange={() => mudar(i as IndiceCor)}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
            <span className="size-6 shrink-0 rounded-full border border-contorno" style={{ background: cor }} aria-hidden="true" />
            <span>
              <span className="sr-only">Cor </span>
              {i + 1}
              {i === 0 && <span className="sr-only"> (base)</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
