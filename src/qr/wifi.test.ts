import { expect, test } from 'vitest'
import { escaparWifi, gerarWifi } from './wifi.ts'

test('escapa \\ ; , : e aspas', () => {
  expect(escaparWifi('a\\b;c,d:e"f')).toBe('a\\\\b\\;c\\,d\\:e\\"f')
})

test('rede WPA com caracteres especiais', () => {
  expect(gerarWifi({ rede: 'Casa;1', senha: 'se:nha,123', seguranca: 'WPA', oculta: false })).toEqual({
    ok: true,
    texto: 'WIFI:T:WPA;S:Casa\\;1;P:se\\:nha\\,123;;',
  })
})

test('rede aberta e oculta', () => {
  expect(gerarWifi({ rede: 'Loja', senha: 'ignorada', seguranca: 'nopass', oculta: true })).toEqual({
    ok: true,
    texto: 'WIFI:T:nopass;S:Loja;H:true;;',
  })
})

test('recusa dados inválidos', () => {
  expect(gerarWifi({ rede: '', senha: '12345678', seguranca: 'WPA', oculta: false }).ok).toBe(false)
  expect(gerarWifi({ rede: 'Casa', senha: '', seguranca: 'WEP', oculta: false }).ok).toBe(false)
  expect(gerarWifi({ rede: 'Casa', senha: '1234567', seguranca: 'WPA', oculta: false }).ok).toBe(false)
})
