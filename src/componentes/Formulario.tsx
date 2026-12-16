import type { ReactNode } from 'react'
import type { ElementoTexto, IndiceCor } from '../geometria/editor.ts'
import { CampoNumero } from './CampoNumero.tsx'

const estiloEntrada = 'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2'

/** Pedaços de formulário usados nas telas Placas e Chaveiros. */

export function baixarArquivo(dados: BlobPart, nome: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([dados], { type: tipo }))
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.click()
  URL.revokeObjectURL(url)
}

export function Bloco({ titulo, aberto, children }: { titulo: string; aberto?: boolean; children: ReactNode }) {
  return (
    <details open={aberto} className="rounded-md border border-slate-200 bg-white">
      <summary className="cursor-pointer px-3 py-2 font-medium">{titulo}</summary>
      <div className="space-y-3 border-t border-slate-200 p-3">{children}</div>
    </details>
  )
}

export function Ativo({ valor, mudar, rotulo = 'Mostrar na placa' }: { valor: boolean; mudar: (v: boolean) => void; rotulo?: string }) {
  return (
    <label className="flex items-center gap-2">
      <input type="checkbox" checked={valor} onChange={(e) => mudar(e.target.checked)} />
      <span className="text-sm font-medium">{rotulo}</span>
    </label>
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

export function EscolhaCor({ cores, valor, mudar }: { cores: string[]; valor: IndiceCor; mudar: (c: IndiceCor) => void }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">Cor</span>
      <select
        className={estiloEntrada}
        value={valor}
        onChange={(e) => mudar(Number(e.target.value) as IndiceCor)}
        style={{ borderLeft: `12px solid ${cores[valor]}` }}
      >
        {cores.map((_, i) => (
          <option key={i} value={i}>
            Cor {i + 1}{i === 0 ? ' (base)' : ''}
          </option>
        ))}
      </select>
    </label>
  )
}

export function EditorTexto({
  titulo,
  elem,
  cores,
  mudar,
}: {
  titulo: string
  elem: ElementoTexto
  cores: string[]
  mudar: (p: Partial<ElementoTexto>) => void
}) {
  return (
    <Bloco titulo={titulo}>
      <Ativo valor={elem.ativo} mudar={(ativo) => mudar({ ativo })} />
      <label className="block">
        <span className="text-sm font-medium">Texto</span>
        <input className={estiloEntrada} value={elem.texto} onChange={(e) => mudar({ texto: e.target.value })} />
      </label>
      <Posicao elem={elem} mudar={mudar} />
      <div className="grid grid-cols-2 gap-3">
        <CampoNumero rotulo="Altura da letra (mm)" valor={elem.altura} mudar={(altura) => mudar({ altura })} />
        <EscolhaCor cores={cores} valor={elem.cor} mudar={(cor) => mudar({ cor })} />
      </div>
    </Bloco>
  )
}

export function Lista({ itens, estilo, papel }: { itens: string[]; estilo: string; papel: 'alert' | 'status' }) {
  if (!itens.length) return null
  return (
    <ul role={papel} className={`list-disc rounded-md p-3 pl-8 text-sm ${estilo}`}>
      {itens.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  )
}
