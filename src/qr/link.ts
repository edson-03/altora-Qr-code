import { falha, sucesso, type Resultado } from './resultado.ts'

export function gerarLink(endereco: string): Resultado {
  let texto = endereco.trim()
  if (!texto) return falha('Digite o endereço do link.')
  if (!/^[a-z][a-z0-9+.-]*:/i.test(texto)) texto = `https://${texto}`

  let url: URL
  try {
    url = new URL(texto)
  } catch {
    return falha('Endereço inválido. Confira se digitou certo, por exemplo: meusite.com.br')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return falha('Use um endereço que comece com http:// ou https://.')
  }
  if (!url.hostname.includes('.')) {
    return falha('Endereço incompleto. Inclua o domínio, por exemplo: meusite.com.br')
  }
  return sucesso(texto)
}
