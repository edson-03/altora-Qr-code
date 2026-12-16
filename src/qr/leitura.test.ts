import jsQR from 'jsqr'
import { describe, expect, test } from 'vitest'
import { tiposQR } from './catalogo.ts'
import { gerarMatriz, MARGEM, type MatrizQR } from './matriz.ts'

/** Desenha a matriz em pixels RGBA, com 4 px por módulo. */
function desenhar(matriz: MatrizQR, escala = 4) {
  const lado = matriz.lado * escala
  const dados = new Uint8ClampedArray(lado * lado * 4)
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      const cor = matriz.modulos[Math.floor(y / escala)][Math.floor(x / escala)] ? 0 : 255
      dados.set([cor, cor, cor, 255], (y * lado + x) * 4)
    }
  }
  return { dados, lado }
}

const exemplos: Record<string, Record<string, string>> = {
  link: { endereco: 'meusite.com.br/cardapio' },
  whatsapp: { numero: '11987654321', mensagem: 'Olá! Vi sua placa.' },
  instagram: { usuario: '@minha.loja' },
  google: { link: 'https://g.page/r/abc123/review' },
  pix: { tipoChave: 'email', chave: 'pix@exemplo.com', nome: 'João da Silva', cidade: 'Curitiba', valor: '10,50' },
  wifi: { rede: 'Café;Wi-Fi', senha: 'senha:segura,1', seguranca: 'WPA', oculta: '' },
}

describe('o QR desenhado é lido de volta com o mesmo texto', () => {
  for (const tipo of tiposQR) {
    test(tipo.nome, () => {
      const r = tipo.gerar(exemplos[tipo.id])
      if (!r.ok) throw new Error(r.erro)
      const { dados, lado } = desenhar(gerarMatriz(r.texto))
      expect(jsQR(dados, lado, lado)?.data).toBe(r.texto)
    })
  }
})

test('matriz tem margem de 4 módulos claros', () => {
  const m = gerarMatriz('teste')
  for (let i = 0; i < m.lado; i++) {
    for (let k = 0; k < MARGEM; k++) {
      expect(m.modulos[k][i] || m.modulos[m.lado - 1 - k][i] || m.modulos[i][k] || m.modulos[i][m.lado - 1 - k]).toBe(false)
    }
  }
  expect(m.modulos[MARGEM][MARGEM]).toBe(true)
})
