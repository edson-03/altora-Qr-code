import { gerarGoogle } from './google.ts'
import { gerarInstagram } from './instagram.ts'
import { gerarLink } from './link.ts'
import { gerarPix, type TipoChavePix } from './pix.ts'
import type { Resultado } from './resultado.ts'
import { gerarWhatsApp } from './whatsapp.ts'
import { gerarWifi, type SegurancaWifi } from './wifi.ts'

export type Campo = {
  nome: string
  rotulo: string
  tipo: 'texto' | 'area' | 'selecao' | 'caixa'
  opcoes?: { valor: string; rotulo: string }[]
  dica?: string
  inicial?: string
}

export type TipoQR = {
  id: string
  nome: string
  campos: Campo[]
  gerar: (v: Record<string, string>) => Resultado
}

export const tiposQR: TipoQR[] = [
  {
    id: 'link',
    nome: 'Link',
    campos: [{ nome: 'endereco', rotulo: 'Endereço', tipo: 'texto', dica: 'meusite.com.br' }],
    gerar: (v) => gerarLink(v.endereco ?? ''),
  },
  {
    id: 'whatsapp',
    nome: 'WhatsApp',
    campos: [
      { nome: 'numero', rotulo: 'Número com DDD', tipo: 'texto', dica: '(11) 98765-4321' },
      { nome: 'mensagem', rotulo: 'Mensagem inicial (opcional)', tipo: 'area' },
    ],
    gerar: (v) => gerarWhatsApp(v.numero ?? '', v.mensagem ?? ''),
  },
  {
    id: 'instagram',
    nome: 'Instagram',
    campos: [{ nome: 'usuario', rotulo: 'Usuário', tipo: 'texto', dica: '@seuperfil' }],
    gerar: (v) => gerarInstagram(v.usuario ?? ''),
  },
  {
    id: 'google',
    nome: 'Google (avaliação)',
    campos: [
      {
        nome: 'link',
        rotulo: 'Link de avaliação',
        tipo: 'texto',
        dica: 'Copie em Perfil da Empresa > Pedir avaliações',
      },
    ],
    gerar: (v) => gerarGoogle(v.link ?? ''),
  },
  {
    id: 'pix',
    nome: 'Pix',
    campos: [
      {
        nome: 'tipoChave',
        rotulo: 'Tipo da chave',
        tipo: 'selecao',
        inicial: 'cpf-cnpj',
        opcoes: [
          { valor: 'cpf-cnpj', rotulo: 'CPF ou CNPJ' },
          { valor: 'telefone', rotulo: 'Telefone' },
          { valor: 'email', rotulo: 'E-mail' },
          { valor: 'aleatoria', rotulo: 'Chave aleatória' },
        ],
      },
      { nome: 'chave', rotulo: 'Chave', tipo: 'texto' },
      { nome: 'nome', rotulo: 'Nome de quem recebe (até 25 letras)', tipo: 'texto' },
      { nome: 'cidade', rotulo: 'Cidade (até 15 letras)', tipo: 'texto' },
      { nome: 'valor', rotulo: 'Valor em R$ (opcional)', tipo: 'texto', dica: '25,90' },
      { nome: 'descricao', rotulo: 'Descrição (opcional)', tipo: 'texto' },
    ],
    gerar: (v) =>
      gerarPix({
        tipoChave: (v.tipoChave ?? 'cpf-cnpj') as TipoChavePix,
        chave: v.chave ?? '',
        nome: v.nome ?? '',
        cidade: v.cidade ?? '',
        valor: v.valor,
        descricao: v.descricao,
      }),
  },
  {
    id: 'wifi',
    nome: 'Wi-Fi',
    campos: [
      { nome: 'rede', rotulo: 'Nome da rede', tipo: 'texto' },
      { nome: 'senha', rotulo: 'Senha', tipo: 'texto' },
      {
        nome: 'seguranca',
        rotulo: 'Segurança',
        tipo: 'selecao',
        inicial: 'WPA',
        opcoes: [
          { valor: 'WPA', rotulo: 'WPA/WPA2/WPA3' },
          { valor: 'WEP', rotulo: 'WEP' },
          { valor: 'nopass', rotulo: 'Aberta (sem senha)' },
        ],
      },
      { nome: 'oculta', rotulo: 'Rede oculta', tipo: 'caixa' },
    ],
    gerar: (v) =>
      gerarWifi({
        rede: v.rede ?? '',
        senha: v.senha ?? '',
        seguranca: (v.seguranca ?? 'WPA') as SegurancaWifi,
        oculta: v.oculta === 'sim',
      }),
  },
]

export function valoresIniciais(tipo: TipoQR): Record<string, string> {
  return Object.fromEntries(tipo.campos.map((c) => [c.nome, c.inicial ?? '']))
}
