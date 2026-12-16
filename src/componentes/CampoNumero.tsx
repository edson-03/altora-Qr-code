import { useId, useState } from 'react'
import { lerNumero } from '../geometria/medidas.ts'
import { estiloEntrada } from './estilos.ts'

const fmt = (n: number) => (Number.isFinite(n) ? String(n).replace('.', ',') : '')

type Unidade = 'mm' | 'R$' | '%' | ''

/** Campo de medida com a unidade dentro. O "(mm)" do rótulo fica só para leitores de tela. */
export function CampoMedida({
  rotulo,
  texto,
  mudar,
  unidade = 'mm',
}: {
  rotulo: string
  texto: string
  mudar: (texto: string) => void
  unidade?: Unidade
}) {
  const id = useId()
  const nome = rotulo.replace(/ \(mm\)$/, '')
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-[0.9375rem] font-semibold">
        {nome}
        {nome !== rotulo && <span className="sr-only"> (mm)</span>}
      </label>
      <div className="relative">
        <input
          id={id}
          className={`${estiloEntrada} font-mono tabular-nums ${unidade ? 'pr-11' : ''}`}
          inputMode="decimal"
          value={texto}
          onChange={(e) => mudar(e.target.value)}
        />
        <span className="pointer-events-none absolute right-3 bottom-3 font-mono text-sm text-tinta-suave" aria-hidden="true">
          {unidade}
        </span>
      </div>
    </div>
  )
}

/** Campo de número que aceita vírgula. Devolve NaN enquanto o texto não for número. */
export function CampoNumero({
  rotulo,
  valor,
  mudar,
  unidade,
}: {
  rotulo: string
  valor: number
  mudar: (n: number) => void
  unidade?: Unidade
}) {
  const [texto, setTexto] = useState(() => fmt(valor))
  // O valor pode mudar por fora (um tamanho pronto, por exemplo): aí vale o novo valor, não o texto digitado.
  const mostrado = Number.isFinite(valor) && lerNumero(texto) !== valor ? fmt(valor) : texto
  return (
    <CampoMedida
      rotulo={rotulo}
      unidade={unidade}
      texto={mostrado}
      mudar={(t) => {
        setTexto(t)
        mudar(lerNumero(t))
      }}
    />
  )
}
