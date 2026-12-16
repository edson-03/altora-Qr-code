import { useState } from 'react'
import { CampoNumero } from '../componentes/CampoNumero.tsx'
import { LIMITE_MESA, lerMesa, salvarMesa } from '../dados/configuracoes.ts'

export function TelaConfiguracoes() {
  const [mesa, setMesa] = useState(lerMesa)
  const [mensagem, setMensagem] = useState<string | null>(null)

  const mudar = (campo: 'largura' | 'profundidade', valor: number) => {
    const nova = { ...mesa, [campo]: valor }
    setMesa(nova)
    const ok = [nova.largura, nova.profundidade].every((v) => Number.isFinite(v) && v >= LIMITE_MESA.min && v <= LIMITE_MESA.max)
    if (ok) {
      salvarMesa(nova)
      setMensagem('Salvo neste navegador.')
    } else {
      setMensagem(`Use valores de ${LIMITE_MESA.min} a ${LIMITE_MESA.max} mm. Enquanto isso, vale o último tamanho salvo.`)
    }
  }

  return (
    <section>
      <h2 className="text-xl font-semibold">Configurações</h2>
      <h3 className="mt-6 font-semibold">Mesa da impressora</h3>
      <div className="mt-3 grid max-w-md gap-4 sm:grid-cols-2">
        <CampoNumero rotulo="Largura (mm)" valor={mesa.largura} mudar={(v) => mudar('largura', v)} />
        <CampoNumero rotulo="Profundidade (mm)" valor={mesa.profundidade} mudar={(v) => mudar('profundidade', v)} />
      </div>
      {mensagem && (
        <p role="status" className="mt-3 text-sm text-slate-600">
          {mensagem}
        </p>
      )}
    </section>
  )
}
