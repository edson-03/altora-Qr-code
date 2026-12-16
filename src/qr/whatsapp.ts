import { falha, sucesso, type Resultado } from './resultado.ts'

/** Número do Brasil: com 10 ou 11 dígitos (DDD + número), o 55 é acrescentado. */
export function gerarWhatsApp(numero: string, mensagem = ''): Resultado {
  let digitos = numero.replace(/\D/g, '')
  if (!digitos) return falha('Digite o número do WhatsApp com DDD.')
  if (digitos.length === 10 || digitos.length === 11) digitos = `55${digitos}`
  if (!/^55\d{10,11}$/.test(digitos)) {
    return falha('Número inválido. Digite DDD + número, por exemplo: (11) 98765-4321.')
  }
  const texto = mensagem.trim()
  return sucesso(`https://wa.me/${digitos}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`)
}
