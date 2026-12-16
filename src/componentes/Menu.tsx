import { useState, type ReactNode } from 'react'

export type Tela = 'inicio' | 'producao' | 'dinamico' | 'ajustes'

const ITENS: { tela: Tela; nome: string; icone: ReactNode }[] = [
  { tela: 'inicio', nome: 'Início', icone: <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" /> },
  { tela: 'producao', nome: 'Produção', icone: <path d="M4 4h4.500v16H4zM10 4h4.500v10H10zM16 4h4v13h-4z" /> },
  {
    tela: 'dinamico',
    nome: 'QR dinâmico',
    icone: <path d="M9 15l6-6M8 11l-2.500 2.500a3.500 3.500 0 0 0 5 5L13 16M16 13l2.500-2.500a3.500 3.500 0 0 0-5-5L11 8" />,
  },
  {
    tela: 'ajustes',
    nome: 'Ajustes',
    icone: <path d="M4 7h9M17 7h3M4 17h3M11 17h9M13 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0" />,
  },
]

const Icone = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" className="size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    {children}
  </svg>
)

const CHAVE = 'gerador-qr-3d:menu-recolhido'

/** Menu na lateral; no celular, embaixo da tela. Durante a edição fica só com ícones e, no celular, some. */
export function Menu({ atual, emAndamento, irPara }: { atual: Tela | null; emAndamento: number; irPara: (t: Tela) => void }) {
  const [recolhido, setRecolhido] = useState(() => localStorage.getItem(CHAVE) === 'sim')
  const editando = atual === null
  const curto = recolhido || editando
  const soIcone = curto ? 'md:sr-only' : ''
  const botao = `relative flex w-full cursor-pointer items-center rounded-lg focus-visible:outline-sobre-menu max-md:min-h-14 max-md:flex-col max-md:justify-center max-md:gap-0.5 max-md:text-sm md:min-h-12 md:gap-3 md:px-3 ${curto ? 'md:justify-center' : ''}`
  return (
    <aside
      className={`z-20 bg-menu text-sobre-menu max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:px-1.5 max-md:pt-1.5 max-md:pb-[calc(0.375rem+env(safe-area-inset-bottom))] md:sticky md:top-0 md:flex md:h-dvh md:shrink-0 md:flex-col md:px-3 md:pt-5 md:pb-3 ${curto ? 'md:w-18' : 'md:w-58'} ${editando ? 'max-md:hidden' : ''}`}
    >
      <div className={`flex items-center gap-3 pb-6 text-[1.0625rem] leading-tight font-bold max-md:hidden ${curto ? 'justify-center' : 'px-2.5'}`}>
        <svg viewBox="0 0 28 28" className="size-7.5 shrink-0" aria-hidden="true">
          <path d="M3 3h22v22H3z" fill="none" className="stroke-acao" strokeWidth={5} strokeLinejoin="round" />
          <path d="M10.500 10.500h7v7h-7z" fill="currentColor" />
        </svg>
        <span className={soIcone}>Gerador de placas QR 3D</span>
      </div>
      <nav aria-label="Principal" className="grid gap-1 max-md:grid-cols-4">
        {ITENS.map((i) => (
          <button
            key={i.tela}
            type="button"
            title={curto ? i.nome : undefined}
            aria-current={i.tela === atual ? 'page' : undefined}
            onClick={() => irPara(i.tela)}
            className={`${botao} ${i.tela === atual ? 'bg-sobre-menu font-bold text-marca' : 'font-medium hover:bg-menu-realce'}`}
          >
            <Icone>{i.icone}</Icone>
            <span className={soIcone}>{i.nome}</span>
            {i.tela === 'producao' && emAndamento > 0 && (
              <span
                className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-sm leading-none font-bold max-md:absolute max-md:top-0.5 max-md:left-[calc(50%+0.375rem)] ${curto ? 'md:absolute md:top-0.5 md:right-0' : 'md:ml-auto'} ${i.tela === atual ? 'bg-marca text-sobre-marca' : 'bg-sobre-menu text-marca'}`}
              >
                <span aria-hidden="true">{emAndamento}</span>
                <span className="sr-only">, {emAndamento} em andamento</span>
              </span>
            )}
          </button>
        ))}
      </nav>
      {!editando && (
        <button
          type="button"
          className={`${botao} mt-auto hover:bg-menu-realce max-md:hidden`}
          onClick={() => {
            localStorage.setItem(CHAVE, recolhido ? '' : 'sim')
            setRecolhido(!recolhido)
          }}
        >
          <Icone>{recolhido ? <path d="M10 6l6 6-6 6" /> : <path d="M14 6l-6 6 6 6" />}</Icone>
          <span className={soIcone}>{recolhido ? 'Expandir menu' : 'Recolher menu'}</span>
        </button>
      )}
    </aside>
  )
}
