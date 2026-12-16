import { useState } from 'react'
import type { ConfigProjeto } from '../dados/projetos.ts'
import type { IconeLido } from '../geometria/svg.ts'
import { contornoDe } from '../pecas/contorno.ts'
import type { Passo } from '../pecas/edicao.ts'
import type { Item } from '../pecas/exame.ts'
import type { Gerada } from '../pecas/usePecaGerada.ts'
import type { MatrizQR } from '../qr/matriz.ts'
import { PecaEmUso } from './PecaSvg.tsx'
import { Previa3D } from './Previa3D.tsx'
import { IconeSituacao } from './Situacao.tsx'
import { VistaCima } from './VistaCima.tsx'

type Vista = 'uso' | 'mesa' | 'cima'
const VISTAS: { vista: Vista; nome: string; dica: string }[] = [
  { vista: 'uso', nome: 'Em uso', dica: 'Celular na mesma escala' },
  { vista: 'mesa', nome: 'Na impressora', dica: 'Arraste para girar, malha de 10 mm' },
  { vista: 'cima', nome: 'De cima', dica: 'Malha de 10 mm' },
]
const SITUACAO = { bom: 'Pronta para imprimir', atencao: 'Dá para melhorar', ruim: 'Precisa de ajuste' }
const num = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',')

/** A peça em destaque: em uso no balcão, em 3D na mesa da impressora ou de cima com as medidas. */
export function Palco({
  dados,
  passo,
  matriz,
  icone,
  gerada,
  gerando,
  exemplo,
  nivel,
}: {
  dados: ConfigProjeto
  passo: Passo
  matriz: MatrizQR
  icone: IconeLido | null
  gerada: Gerada | null
  gerando: boolean
  /** Ainda falta o conteúdo: a peça mostrada é só um exemplo. */
  exemplo: boolean
  nivel: Item['nivel']
}) {
  // A escolha vale só para o passo em que foi feita.
  const [escolha, setEscolha] = useState<{ passo: Passo; vista: Vista } | null>(null)
  const vistas = dados.tipo === 'chaveiro' ? VISTAS.slice(1) : VISTAS
  const padrao: Vista = passo < 2 && dados.tipo !== 'chaveiro' ? 'uso' : 'mesa'
  const vista = escolha?.passo === passo && vistas.some((v) => v.vista === escolha.vista) ? escolha.vista : padrao
  const { largura, altura, sobra } = contornoDe(dados)

  return (
    <section
      aria-label="Prévia"
      className="sticky top-0 isolate flex flex-col overflow-hidden bg-mesa text-sobre-mesa max-md:z-10 md:h-dvh"
    >
      <div className="relative z-10 flex items-center justify-between gap-3 px-3 py-2 text-sm md:px-5 md:py-3.5">
        <span role="status" className="flex items-center gap-2 rounded-controle bg-superficie px-3 py-2 text-[0.9375rem] font-semibold text-tinta shadow">
          {!exemplo && !gerando && <IconeSituacao nivel={nivel} />}
          {exemplo ? 'Exemplo de peça' : gerando ? 'Atualizando…' : SITUACAO[nivel]}
        </span>
        <span className="text-right font-mono tabular-nums">
          {num(largura + sobra.esquerda)} × {num(altura + sobra.topo)} mm
          {gerada && <span className="max-md:hidden"> · {num(gerada.gramas)} g</span>}
        </span>
      </div>

      <div className="relative min-h-0 max-md:h-54 md:flex-1">
        {vista === 'uso' && <PecaEmUso dados={dados} matriz={matriz} icone={icone} />}
        {vista === 'cima' && <VistaCima dados={dados} gerada={gerada} />}
        {/* A prévia 3D fica montada e escondida, para não perder o giro ao trocar de vista. */}
        {gerada ? (
          <div className={vista === 'mesa' ? '' : 'hidden'}>
            <Previa3D partes={gerada.previa} />
          </div>
        ) : (
          vista === 'mesa' && (
            <p className="absolute inset-0 grid place-items-center p-6 text-center font-semibold">
              {gerando ? 'Montando a peça…' : 'Corrija as medidas para ver a peça.'}
            </p>
          )
        )}
      </div>

      <div className="relative z-10 flex items-center justify-between gap-3 px-3 pb-2 text-sm md:px-5 md:py-3.5">
        <div role="group" aria-label="Como ver a peça" className="flex rounded-lg bg-superficie p-0.5 text-tinta shadow">
          {vistas.map((v) => (
            <button
              key={v.vista}
              type="button"
              aria-pressed={vista === v.vista}
              onClick={() => setEscolha({ passo, vista: v.vista })}
              className="min-h-10 cursor-pointer rounded-controle px-2.5 text-[0.9375rem] font-semibold hover:bg-fundo aria-pressed:bg-marca aria-pressed:text-sobre-marca md:px-3.5"
            >
              {v.nome}
            </button>
          ))}
        </div>
        <span className="text-right max-md:hidden">{VISTAS.find((v) => v.vista === vista)?.dica}</span>
      </div>
    </section>
  )
}
