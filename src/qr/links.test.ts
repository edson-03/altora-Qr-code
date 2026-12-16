import { describe, expect, test } from 'vitest'
import { gerarGoogle } from './google.ts'
import { gerarInstagram } from './instagram.ts'
import { gerarLink } from './link.ts'
import { gerarWhatsApp } from './whatsapp.ts'

describe('gerarLink', () => {
  test('acrescenta https:// quando falta', () => {
    expect(gerarLink(' meusite.com.br/a ')).toEqual({ ok: true, texto: 'https://meusite.com.br/a' })
    expect(gerarLink('http://x.com')).toEqual({ ok: true, texto: 'http://x.com' })
  })
  test('recusa vazio, sem domínio e outros protocolos', () => {
    expect(gerarLink('').ok).toBe(false)
    expect(gerarLink('meusite').ok).toBe(false)
    expect(gerarLink('javascript:alert(1)').ok).toBe(false)
    expect(gerarLink('ftp://x.com').ok).toBe(false)
  })
})

describe('gerarWhatsApp', () => {
  test('acrescenta 55 e codifica a mensagem', () => {
    expect(gerarWhatsApp('(11) 98765-4321', 'Olá, quero um orçamento & mais')).toEqual({
      ok: true,
      texto: 'https://wa.me/5511987654321?text=Ol%C3%A1%2C%20quero%20um%20or%C3%A7amento%20%26%20mais',
    })
    expect(gerarWhatsApp('+55 11 3333-4444')).toEqual({ ok: true, texto: 'https://wa.me/551133334444' })
  })
  test('recusa número inválido', () => {
    expect(gerarWhatsApp('').ok).toBe(false)
    expect(gerarWhatsApp('98765-4321').ok).toBe(false)
  })
})

describe('gerarInstagram', () => {
  test('remove o @', () => {
    expect(gerarInstagram('@minha.loja_3d')).toEqual({ ok: true, texto: 'https://instagram.com/minha.loja_3d' })
  })
  test('recusa usuário inválido', () => {
    expect(gerarInstagram('').ok).toBe(false)
    expect(gerarInstagram('nome com espaço').ok).toBe(false)
  })
})

describe('gerarGoogle', () => {
  test('aceita o link de avaliação', () => {
    expect(gerarGoogle('https://g.page/r/abc123/review')).toEqual({ ok: true, texto: 'https://g.page/r/abc123/review' })
  })
  test('recusa vazio', () => {
    expect(gerarGoogle(' ').ok).toBe(false)
  })
})
