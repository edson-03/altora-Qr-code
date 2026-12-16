import { useMemo } from 'react'
import type { ConteudoSalvo } from '../dados/projetos.ts'
import { TEXTO_EXEMPLO } from '../pecas/modelos.ts'
import { tiposQR } from '../qr/catalogo.ts'
import { gerarMatriz } from '../qr/matriz.ts'

/** Campos que ficam em "Mais opções": os marcados como opcionais e os que quase ninguém muda. */
export const campoOpcional = (c: { nome: string; rotulo: string }) =>
  c.rotulo.includes('(opcional)') || c.nome === 'seguranca' || c.nome === 'oculta'

/** Lê o conteúdo do QR: tipo, texto, matriz e o que falta. */
export function useConteudoQR(conteudo: ConteudoSalvo) {
  const tipo = tiposQR.find((t) => t.id === conteudo.tipoId) ?? tiposQR[0]
  const resultado = tipo.gerar(conteudo.valores)
  const texto = resultado.ok ? resultado.texto : null
  const preenchido = tipo.campos.some((c) => c.tipo !== 'selecao' && c.tipo !== 'caixa' && conteudo.valores[c.nome])
  const matriz = useMemo(() => (texto ? gerarMatriz(texto) : null), [texto])
  /** Matriz para desenhar: a verdadeira ou, sem conteúdo, a de exemplo. */
  const matrizPrevia = useMemo(() => matriz ?? gerarMatriz(TEXTO_EXEMPLO), [matriz])
  return { tipo, resultado, texto, preenchido, matriz, matrizPrevia }
}

export type ConteudoQR = ReturnType<typeof useConteudoQR>
