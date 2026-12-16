import { gerarLink } from './link.ts'
import { falha, type Resultado } from './resultado.ts'

/** Link "Pedir avaliações" copiado do Perfil da Empresa no Google. */
export function gerarGoogle(link: string): Resultado {
  if (!link.trim()) return falha('Cole o link de avaliação copiado do seu Perfil da Empresa no Google.')
  return gerarLink(link)
}
