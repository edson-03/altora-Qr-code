import { useCallback, useEffect, useState } from 'react'

export type Avisar = (texto: string, desfazer?: () => void) => void
type Recado = { texto: string; desfazer?: () => void; vez: number }

/** Recado curto embaixo da tela, com "Desfazer" quando dá para voltar atrás. */
export function useRecado() {
  const [recado, setRecado] = useState<Recado | null>(null)
  const avisar: Avisar = useCallback((texto, desfazer) => setRecado({ texto, desfazer, vez: Date.now() }), [])

  useEffect(() => {
    if (!recado) return
    const fim = setTimeout(() => setRecado(null), recado.desfazer ? 10_000 : 4500)
    return () => clearTimeout(fim)
  }, [recado])

  const caixa = (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-30 flex justify-center">
      {recado && (
        <div className="pointer-events-auto flex items-center gap-3 rounded-lg bg-tinta px-4 py-2 text-white shadow-lg">
          <span className="py-1.5">{recado.texto}</span>
          {recado.desfazer && (
            <button
              type="button"
              className="min-h-alvo cursor-pointer px-2 font-bold text-[#ffb59c] underline focus-visible:outline-white"
              onClick={() => {
                recado.desfazer?.()
                setRecado(null)
              }}
            >
              Desfazer
            </button>
          )}
        </div>
      )}
    </div>
  )
  return { avisar, caixa }
}
