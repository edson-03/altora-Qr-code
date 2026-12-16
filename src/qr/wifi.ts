import { falha, sucesso, type Resultado } from './resultado.ts'

export type SegurancaWifi = 'WPA' | 'WEP' | 'nopass'

export type DadosWifi = {
  rede: string
  senha: string
  seguranca: SegurancaWifi
  oculta: boolean
}

/** Escapa \ ; , : e aspas, como pede o formato WIFI:. */
export function escaparWifi(valor: string): string {
  return valor.replace(/([\\;,:"])/g, '\\$1')
}

export function gerarWifi({ rede, senha, seguranca, oculta }: DadosWifi): Resultado {
  if (!rede) return falha('Digite o nome da rede Wi-Fi.')
  if (seguranca !== 'nopass' && !senha) {
    return falha('Digite a senha da rede, ou escolha "Aberta (sem senha)".')
  }
  if (seguranca === 'WPA' && (senha.length < 8 || senha.length > 63)) {
    return falha('Senha WPA precisa ter de 8 a 63 caracteres. Confira a senha digitada.')
  }
  let texto = `WIFI:T:${seguranca};S:${escaparWifi(rede)};`
  if (seguranca !== 'nopass') texto += `P:${escaparWifi(senha)};`
  if (oculta) texto += 'H:true;'
  return sucesso(`${texto};`)
}
