import type { Item } from '../pecas/exame.ts'

const visual = {
  bom: { cor: 'text-bom', caminho: 'M4 10.500l4 4 8-9' },
  atencao: { cor: 'text-atencao', caminho: 'M10 2l9 16H1zM10 7.500v5M10 14v2' },
  ruim: { cor: 'text-ruim', caminho: 'M6.500 2h7L18 6.500v7L13.500 18h-7L2 13.500v-7zM7 7l6 6M13 7l-6 6' },
}

export function IconeSituacao({ nivel }: { nivel: Item['nivel'] }) {
  return (
    <svg viewBox="0 0 20 20" className={`size-5 shrink-0 ${visual[nivel].cor}`} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinejoin="round" aria-hidden="true">
      <path d={visual[nivel].caminho} />
    </svg>
  )
}
