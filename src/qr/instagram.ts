import { falha, sucesso, type Resultado } from './resultado.ts'

export function gerarInstagram(usuario: string): Resultado {
  const nome = usuario.trim().replace(/^@/, '')
  if (!nome) return falha('Digite o nome de usuário do Instagram.')
  if (!/^[A-Za-z0-9._]{1,30}$/.test(nome)) {
    return falha('Usuário inválido. Use só letras, números, ponto e sublinhado, até 30 caracteres.')
  }
  return sucesso(`https://instagram.com/${nome}`)
}
