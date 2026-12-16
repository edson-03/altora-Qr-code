/** Regras puras do redirecionador (o arquivo principal do Worker só pode exportar o handler). */

/** Sem 0, o, 1, l e i, que se confundem. */
export const ALFABETO = '23456789abcdefghjkmnpqrstuvwxyz'
export const TAMANHO_CODIGO = 7
const MAX_DESTINO = 2000

export function gerarCodigo(): string {
  // Sorteio sem viés: descarta bytes acima do maior múltiplo do tamanho do alfabeto.
  const limite = 256 - (256 % ALFABETO.length)
  let codigo = ''
  while (codigo.length < TAMANHO_CODIGO) {
    for (const b of crypto.getRandomValues(new Uint8Array(16))) {
      if (b < limite && codigo.length < TAMANHO_CODIGO) codigo += ALFABETO[b % ALFABETO.length]
    }
  }
  return codigo
}

/** Devolve o destino normalizado ou uma mensagem de erro. */
export function validarDestino(valor: unknown): { ok: true; destino: string } | { ok: false; erro: string } {
  if (typeof valor !== 'string' || !valor.trim()) return { ok: false, erro: 'Informe o destino.' }
  if (valor.length > MAX_DESTINO) return { ok: false, erro: `O destino passa de ${MAX_DESTINO} caracteres.` }
  let url: URL
  try {
    url = new URL(valor.trim())
  } catch {
    return { ok: false, erro: 'O destino não é um endereço válido. Use um link completo, começando com https://.' }
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { ok: false, erro: 'O destino precisa começar com http:// ou https://.' }
  }
  return { ok: true, destino: url.href }
}
