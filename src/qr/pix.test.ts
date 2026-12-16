import { describe, expect, test } from 'vitest'
import { crc16, gerarPix, normalizarValor, semAcentos } from './pix.ts'

const base = { tipoChave: 'aleatoria' as const, chave: '123e4567-e12b-12d1-a456-426655440000', nome: 'Fulano de Tal', cidade: 'BRASILIA' }

/** Lê os campos ID-tamanho-valor do BR Code. */
function lerCampos(texto: string): Record<string, string> {
  const campos: Record<string, string> = {}
  let i = 0
  while (i < texto.length) {
    const id = texto.slice(i, i + 2)
    const tam = Number(texto.slice(i + 2, i + 4))
    campos[id] = texto.slice(i + 4, i + 4 + tam)
    i += 4 + tam
  }
  return campos
}

describe('crc16', () => {
  test('valor de referência do CRC-16/CCITT-FALSE', () => {
    expect(crc16('123456789')).toBe('29B1')
  })
})

describe('gerarPix', () => {
  test('igual ao exemplo do manual do BR Code', () => {
    expect(gerarPix(base)).toEqual({
      ok: true,
      texto:
        '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D',
    })
  })

  test('com valor, descrição e acentos', () => {
    const r = gerarPix({ ...base, nome: 'José Conceição', cidade: 'São Paulo', valor: '1.234,5', descricao: 'Café' })
    if (!r.ok) throw new Error(r.erro)
    const c = lerCampos(r.texto)
    expect(c['54']).toBe('1234.50')
    expect(c['59']).toBe('Jose Conceicao')
    expect(c['60']).toBe('Sao Paulo')
    expect(lerCampos(c['26'])['02']).toBe('Cafe')
    expect(r.texto.slice(-4)).toBe(crc16(r.texto.slice(0, -4)))
  })

  test('normaliza cada tipo de chave', () => {
    const chave = (tipoChave: 'cpf-cnpj' | 'telefone' | 'email', valor: string) => {
      const r = gerarPix({ ...base, tipoChave, chave: valor })
      if (!r.ok) throw new Error(r.erro)
      return lerCampos(lerCampos(r.texto)['26'])['01']
    }
    expect(chave('cpf-cnpj', '123.456.789-09')).toBe('12345678909')
    expect(chave('cpf-cnpj', '12.345.678/0001-95')).toBe('12345678000195')
    expect(chave('telefone', '(11) 98765-4321')).toBe('+5511987654321')
    expect(chave('email', ' Fulano@Exemplo.com ')).toBe('fulano@exemplo.com')
  })

  test('recusa dados inválidos com mensagem', () => {
    expect(gerarPix({ ...base, chave: '' }).ok).toBe(false)
    expect(gerarPix({ ...base, tipoChave: 'cpf-cnpj', chave: '123' }).ok).toBe(false)
    expect(gerarPix({ ...base, nome: 'Um nome muito comprido demais aqui' }).ok).toBe(false)
    expect(gerarPix({ ...base, cidade: 'Cidade com nome grande' }).ok).toBe(false)
    expect(gerarPix({ ...base, valor: 'abc' }).ok).toBe(false)
  })
})

describe('auxiliares', () => {
  test('normalizarValor aceita vírgula e ponto', () => {
    expect(normalizarValor('25,90')).toEqual({ ok: true, texto: '25.90' })
    expect(normalizarValor('25.9')).toEqual({ ok: true, texto: '25.90' })
    expect(normalizarValor('R$ 10')).toEqual({ ok: true, texto: '10.00' })
    expect(normalizarValor('0').ok).toBe(false)
    expect(normalizarValor('1,234').ok).toBe(false)
  })

  test('semAcentos', () => {
    expect(semAcentos('Ação Çãõ ü')).toBe('Acao Cao u')
  })
})
