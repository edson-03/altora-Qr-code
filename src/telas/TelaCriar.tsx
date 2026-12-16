import { useState } from 'react'
import { CamposQR } from '../componentes/CamposQR.tsx'
import { Plaquinha } from '../componentes/Plaquinha.tsx'
import { QrSvg } from '../componentes/QrSvg.tsx'
import { SalvarProjeto } from '../componentes/SalvarProjeto.tsx'
import { useConteudoQR } from '../componentes/useConteudoQR.ts'
import { completarPlaquinha, PLAQUINHA_PADRAO, type Projeto } from '../dados/projetos.ts'

type ProjetoPlaquinha = Extract<Projeto, { tipo: 'plaquinha' }>

export function TelaCriar({ projeto, aoSalvar }: { projeto: ProjetoPlaquinha | null; aoSalvar: (p: Projeto) => void }) {
  const conteudo = useConteudoQR(projeto?.config.conteudo)
  const [plaquinha, setPlaquinha] = useState(() => (projeto ? completarPlaquinha(projeto.config.plaquinha) : PLAQUINHA_PADRAO))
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
      <Plaquinha matriz={matriz} estado={plaquinha} mudarEstado={setPlaquinha} />
      <div className="mt-6">
        <SalvarProjeto
          projeto={projeto}
          dados={{ tipo: 'plaquinha', config: { conteudo: conteudo.salvo, plaquinha } }}
          aoSalvar={aoSalvar}
        />
      </div>
    </section>
  )
}
