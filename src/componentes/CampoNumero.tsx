import { useState } from 'react'
import { lerNumero } from '../geometria/medidas.ts'

const fmt = (n: number) => (Number.isFinite(n) ? String(n).replace('.', ',') : '')

/** Campo de número em mm que aceita vírgula. Devolve NaN enquanto o texto não for número. */
export function CampoNumero({ rotulo, valor, mudar }: { rotulo: string; valor: number; mudar: (n: number) => void }) {
  const [texto, setTexto] = useState(() => fmt(valor))
  return (
    <label className="block">
      <span className="text-sm font-medium">{rotulo}</span>
      <input
        className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2"
        inputMode="decimal"
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value)
          mudar(lerNumero(e.target.value))
        }}
      />
    </label>
  )
}
