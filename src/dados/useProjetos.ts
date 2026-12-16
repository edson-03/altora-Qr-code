import { liveQuery } from 'dexie'
import { useEffect, useState } from 'react'
import { banco, type Projeto } from './projetos.ts'

/** Todos os projetos, do mais recente para o mais antigo. Atualiza sozinho quando o banco muda. */
export function useProjetos(): { projetos: Projeto[] | null; erro: string | null } {
  const [projetos, setProjetos] = useState<Projeto[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  useEffect(() => {
    const assinatura = liveQuery(() => banco.projetos.orderBy('atualizadoEm').reverse().toArray()).subscribe({
      next: setProjetos,
      error: (e) => setErro(`Não consegui ler as peças: ${e instanceof Error ? e.message : e}. Recarregue a página.`),
    })
    return () => assinatura.unsubscribe()
  }, [])
  return { projetos, erro }
}
