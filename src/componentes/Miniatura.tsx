import { memo, useMemo } from 'react'
import type { ConfigProjeto } from '../dados/projetos.ts'
import { lerIconeSVG } from '../geometria/svg.ts'
import { completarDados } from '../pecas/edicao.ts'
import { configDe } from '../pecas/modelos.ts'
import { nomesDe } from '../pecas/usePecaGerada.ts'
import { PecaPlana } from './PecaSvg.tsx'
import { useConteudoQR } from './useConteudoQR.ts'

/** Desenho de frente da peça. Sem conteúdo no QR, usa um de exemplo. */
export const Miniatura = memo(function Miniatura({ dados, className }: { dados: ConfigProjeto; className?: string }) {
  const completos = useMemo(() => completarDados(dados), [dados])
  const { matrizPrevia } = useConteudoQR(completos.config.conteudo)
  const svg = configDe(completos)?.icone.svg
  const icone = useMemo(() => {
    const lido = svg ? lerIconeSVG(svg) : null
    return lido && !('erro' in lido) ? lido : null
  }, [svg])
  return <PecaPlana dados={completos} matriz={matrizPrevia} icone={icone} nome={nomesDe(completos)[0]} className={className} />
})

/** Miniatura em um quadrado, para listas. */
export const QuadroMini = ({ dados }: { dados: ConfigProjeto }) => (
  <span className="grid size-13 shrink-0 place-items-center rounded-lg bg-balcao">
    <Miniatura dados={dados} className="h-10.5 max-w-11" />
  </span>
)
