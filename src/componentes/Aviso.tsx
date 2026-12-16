import type { ReactNode } from 'react'

export type TipoAviso = 'ruim' | 'atencao' | 'bom' | 'instrucao'

const visual: Record<TipoAviso, { caixa: string; icone: string; desenho: ReactNode }> = {
  ruim: {
    caixa: 'bg-ruim-fundo',
    icone: 'text-ruim',
    desenho: <path d="M6.5 2h7L18 6.5v7L13.5 18h-7L2 13.5v-7zM7 7l6 6M13 7l-6 6" />,
  },
  atencao: { caixa: 'bg-atencao-fundo', icone: 'text-atencao', desenho: <path d="M10 2l9 16H1zM10 7.5v5M10 14v2" /> },
  bom: { caixa: 'bg-bom-fundo', icone: 'text-bom', desenho: <path d="M4 10.5l4 4 8-9" /> },
  instrucao: { caixa: 'border border-marca bg-superficie', icone: 'text-marca', desenho: <path d="M10 2a8 8 0 1 0 0 16a8 8 0 1 0 0-16M10 9v5.5M10 5.5v2" /> },
}

/** Mensagem com ícone. Erro usa papel de alerta; os outros, de status. */
export function Aviso({ tipo, children, className = '' }: { tipo: TipoAviso; children: ReactNode; className?: string }) {
  const { caixa, icone, desenho } = visual[tipo]
  return (
    <div role={tipo === 'ruim' ? 'alert' : 'status'} className={`flex gap-2.5 rounded-controle p-3 text-[0.9375rem] leading-snug ${caixa} ${className}`}>
      <svg viewBox="0 0 20 20" className={`size-5 shrink-0 ${icone}`} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden="true">
        {desenho}
      </svg>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
