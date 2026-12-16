import { CamposQR } from '../componentes/CamposQR.tsx'
import { Plaquinha } from '../componentes/Plaquinha.tsx'
import { QrSvg } from '../componentes/QrSvg.tsx'
import { useConteudoQR } from '../componentes/useConteudoQR.ts'

export function TelaCriar() {
  const conteudo = useConteudoQR()
  const { resultado, texto, matriz, preenchido } = conteudo

  return (
    <section>
      <h2 className="text-xl font-semibold">Criar</h2>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <CamposQR conteudo={conteudo} />

        <div className="flex flex-col items-center gap-3">
          {matriz ? (
            <>
              <QrSvg matriz={matriz} />
              <p className="w-full break-all rounded-md bg-slate-100 p-2 font-mono text-xs">
                {texto}
              </p>
            </>
          ) : (
            preenchido && !resultado.ok && (
              <p role="alert" className="w-full rounded-md bg-red-50 p-3 text-sm text-red-800">
                {resultado.erro}
              </p>
            )
          )}
        </div>
      </div>
      <Plaquinha matriz={matriz} />
    </section>
  )
}
