import { falha, sucesso, type Resultado } from './resultado.ts'

export type TipoChavePix = 'cpf-cnpj' | 'telefone' | 'email' | 'aleatoria'

export type DadosPix = {
  tipoChave: TipoChavePix
  chave: string
  nome: string
  cidade: string
  valor?: string
  descricao?: string
}

/** CRC16-CCITT: polinômio 0x1021, valor inicial 0xFFFF. */
export function crc16(texto: string): string {
  let crc = 0xffff
  for (const byte of new TextEncoder().encode(texto)) {
    crc ^= byte << 8
    for (let i = 0; i < 8; i++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

const campo = (id: string, valor: string) => `${id}${String(valor.length).padStart(2, '0')}${valor}`

/** Remove acentos e deixa só caracteres ASCII imprimíveis. */
export function semAcentos(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\x20-\x7E]/g, '')
    .trim()
}

function normalizarChave(tipo: TipoChavePix, chave: string): Resultado {
  const bruta = chave.trim()
  if (!bruta) return falha('Digite a chave Pix.')
  switch (tipo) {
    case 'cpf-cnpj': {
      const d = bruta.replace(/\D/g, '')
      if (d.length !== 11 && d.length !== 14) {
        return falha('CPF precisa ter 11 dígitos e CNPJ, 14. Confira a chave.')
      }
      return sucesso(d)
    }
    case 'telefone': {
      let d = bruta.replace(/\D/g, '')
      if (d.length === 10 || d.length === 11) d = `55${d}`
      if (!/^55\d{10,11}$/.test(d)) return falha('Telefone inválido. Digite DDD + número.')
      return sucesso(`+${d}`)
    }
    case 'email': {
      const e = bruta.toLowerCase()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) || e.length > 77) {
        return falha('E-mail inválido. Confira a chave digitada.')
      }
      return sucesso(e)
    }
    case 'aleatoria': {
      const a = bruta.toLowerCase()
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(a)) {
        return falha('Chave aleatória inválida. Copie a chave completa do app do banco (36 caracteres).')
      }
      return sucesso(a)
    }
  }
}

/** Aceita "12,50", "12.50" e "1.234,56". Devolve com ponto e duas casas. */
export function normalizarValor(valor: string): Resultado {
  let v = valor.replace(/\s/g, '').replace(/^R\$/i, '')
  if (v.includes(',')) v = v.replace(/\./g, '').replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(v)) return falha('Valor inválido. Use números, por exemplo: 25,90')
  const n = Number(v)
  if (n <= 0) return falha('O valor precisa ser maior que zero, ou deixe em branco.')
  const texto = n.toFixed(2)
  if (texto.length > 13) return falha('Valor alto demais para o Pix.')
  return sucesso(texto)
}

/** BR Code estático (Pix copia e cola). */
export function gerarPix(dados: DadosPix): Resultado {
  const chave = normalizarChave(dados.tipoChave, dados.chave)
  if (!chave.ok) return chave

  const nome = semAcentos(dados.nome)
  if (!nome) return falha('Digite o nome de quem recebe.')
  if (nome.length > 25) return falha(`O nome tem ${nome.length} caracteres e o limite do Pix é 25. Abrevie.`)

  const cidade = semAcentos(dados.cidade)
  if (!cidade) return falha('Digite a cidade de quem recebe.')
  if (cidade.length > 15) return falha(`A cidade tem ${cidade.length} caracteres e o limite do Pix é 15. Abrevie.`)

  let valor = ''
  if (dados.valor?.trim()) {
    const r = normalizarValor(dados.valor)
    if (!r.ok) return r
    valor = r.texto
  }

  const descricao = semAcentos(dados.descricao ?? '')
  let conta = campo('00', 'br.gov.bcb.pix') + campo('01', chave.texto)
  if (descricao) conta += campo('02', descricao)
  if (conta.length > 99) return falha('Chave e descrição juntas ficaram longas demais. Encurte a descrição.')

  const corpo =
    campo('00', '01') +
    campo('26', conta) +
    campo('52', '0000') +
    campo('53', '986') +
    (valor ? campo('54', valor) : '') +
    campo('58', 'BR') +
    campo('59', nome) +
    campo('60', cidade) +
    campo('62', campo('05', '***')) +
    '6304'
  return sucesso(corpo + crc16(corpo))
}
