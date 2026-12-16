import { useMemo, useState } from 'react'
import { tiposQR, valoresIniciais } from '../qr/catalogo.ts'
import { gerarMatriz } from '../qr/matriz.ts'

/** Estado do formulário de conteúdo do QR: tipo escolhido, valores, texto e matriz. */
export function useConteudoQR() {
  const [tipo, setTipo] = useState(tiposQR[0])
  const [valores, setValores] = useState(() => valoresIniciais(tiposQR[0]))

  const resultado = tipo.gerar(valores)
  const texto = resultado.ok ? resultado.texto : null
  const matriz = useMemo(() => (texto ? gerarMatriz(texto) : null), [texto])

  const escolherTipo = (id: string) => {
    const novo = tiposQR.find((t) => t.id === id) ?? tiposQR[0]
    setTipo(novo)
    setValores(valoresIniciais(novo))
  }
  const mudar = (nome: string, valor: string) => setValores((v) => ({ ...v, [nome]: valor }))
  const preenchido = tipo.campos.some((c) => c.tipo !== 'selecao' && c.tipo !== 'caixa' && valores[c.nome])

  return { tipo, valores, escolherTipo, mudar, resultado, texto, matriz, preenchido }
}

export type ConteudoQR = ReturnType<typeof useConteudoQR>
