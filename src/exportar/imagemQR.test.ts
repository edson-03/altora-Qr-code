import jsQR from 'jsqr'
import { expect, test } from 'vitest'
import { gerarMatriz } from '../qr/matriz.ts'
import { tiposQR } from '../qr/catalogo.ts'
import { pixelsQR, svgQR } from './imagemQR.ts'

const pix = tiposQR.find((t) => t.id === 'pix')!.gerar({ tipoChave: 'email', chave: 'pix@exemplo.com', nome: 'João da Silva', cidade: 'Curitiba', valor: '10,50' })
if (!pix.ok) throw new Error(pix.erro)

for (const [nome, texto] of [
  ['link', 'https://altora3d.com.br/cardapio'],
  ['Pix', pix.texto],
]) {
  test(`PNG/JPG: os pixels são lidos de volta com o mesmo texto (${nome})`, () => {
    const matriz = gerarMatriz(texto)
    const { dados, lado } = pixelsQR(matriz)
    expect(lado % matriz.lado).toBe(0) // módulos de tamanho inteiro, sem borrar
    expect(lado).toBeGreaterThanOrEqual(900)
    expect(lado).toBeLessThanOrEqual(1100)
    expect(jsQR(dados, lado, lado)?.data).toBe(texto)
  })
}

test('SVG: fundo branco, um quadrado por módulo escuro e tamanho da matriz', () => {
  const matriz = gerarMatriz('https://altora3d.com.br')
  const svg = svgQR(matriz)
  const escuros = matriz.modulos.flat().filter(Boolean).length
  expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
  expect(svg).toContain(`viewBox="0 0 ${matriz.lado} ${matriz.lado}"`)
  expect(svg).toContain(`<rect width="${matriz.lado}" height="${matriz.lado}" fill="#fff"/>`)
  expect(svg.match(/h1v1h-1z/g)).toHaveLength(escuros)
  // O SVG é lido pelo navegador como imagem válida.
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
  expect(doc.querySelector('parsererror')).toBeNull()
})
