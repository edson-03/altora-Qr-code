import { strFromU8, unzipSync } from 'fflate'
import { expect, test } from 'vitest'
import type { Malha } from '../geometria/placa.ts'
import { arquivo3MF } from './tresmf.ts'

// Tetraedro simples, só para testar a estrutura do arquivo.
const tetraedro = (dz: number): Malha => ({
  vertices: new Float32Array([0, 0, dz, 10, 0, dz, 0, 10, dz, 0, 0, dz + 10]),
  triangulos: new Uint32Array([0, 2, 1, 0, 1, 3, 1, 2, 3, 0, 3, 2]),
})

const NS = 'http://schemas.microsoft.com/3dmanufacturing/core/2015/02'

function abrir() {
  const zip = arquivo3MF([
    {
      nome: 'Plaquinha <teste>',
      partes: [
        { nome: 'Base', cor: '#ffffff', malha: tetraedro(0) },
        { nome: 'QR', cor: '#000000', malha: tetraedro(1.25) },
      ],
    },
  ])
  return unzipSync(zip)
}

test('ZIP tem os três arquivos obrigatórios', () => {
  const arquivos = abrir()
  expect(Object.keys(arquivos).sort()).toEqual(['3D/3dmodel.model', '[Content_Types].xml', '_rels/.rels'])

  const tipos = new DOMParser().parseFromString(strFromU8(arquivos['[Content_Types].xml']), 'application/xml')
  const extensoes = [...tipos.getElementsByTagName('Default')].map((d) => [d.getAttribute('Extension'), d.getAttribute('ContentType')])
  expect(extensoes).toContainEqual(['model', 'application/vnd.ms-package.3dmanufacturing-3dmodel+xml'])
  expect(extensoes).toContainEqual(['rels', 'application/vnd.openxmlformats-package.relationships+xml'])

  const rels = new DOMParser().parseFromString(strFromU8(arquivos['_rels/.rels']), 'application/xml')
  const rel = rels.getElementsByTagName('Relationship')[0]
  expect(rel.getAttribute('Target')).toBe('/3D/3dmodel.model')
  expect(rel.getAttribute('Type')).toBe('http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel')
})

test('XML do modelo: unidade, partes nomeadas, malhas, componentes e build', () => {
  const xml = strFromU8(abrir()['3D/3dmodel.model'])
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  expect(doc.getElementsByTagName('parsererror')).toHaveLength(0)

  const model = doc.documentElement
  expect(model.localName).toBe('model')
  expect(model.namespaceURI).toBe(NS)
  expect(model.getAttribute('unit')).toBe('millimeter')

  const cores = [...doc.getElementsByTagName('base')].map((b) => b.getAttribute('displaycolor'))
  expect(cores).toEqual(['#FFFFFFFF', '#000000FF'])

  const objetos = [...doc.getElementsByTagName('object')]
  expect(objetos.map((o) => o.getAttribute('name'))).toEqual(['Base', 'QR', 'Plaquinha <teste>'])

  for (const obj of objetos.slice(0, 2)) {
    expect(obj.getAttribute('type')).toBe('model')
    expect(obj.getAttribute('pid')).toBe('1')
    const vertices = obj.getElementsByTagName('vertex')
    const triangulos = [...obj.getElementsByTagName('triangle')]
    expect(vertices).toHaveLength(4)
    expect(triangulos).toHaveLength(4)
    for (const t of triangulos) {
      for (const v of ['v1', 'v2', 'v3']) expect(Number(t.getAttribute(v))).toBeLessThan(vertices.length)
    }
  }
  expect(objetos[1].getElementsByTagName('vertex')[0].getAttribute('z')).toBe('1.25')

  const componentes = [...objetos[2].getElementsByTagName('component')].map((c) => c.getAttribute('objectid'))
  expect(componentes).toEqual([objetos[0].getAttribute('id'), objetos[1].getAttribute('id')])

  const itens = [...doc.getElementsByTagName('item')]
  expect(itens).toHaveLength(1)
  expect(itens[0].getAttribute('objectid')).toBe(objetos[2].getAttribute('id'))
})

test('vários objetos: cada um com as suas partes e o seu item de impressão', () => {
  const zip = arquivo3MF([
    { nome: 'Placa', partes: [{ nome: 'Cor 1 (base)', cor: '#ffffff', malha: tetraedro(0) }, { nome: 'Cor 2', cor: '#000000', malha: tetraedro(2) }] },
    { nome: 'Base de mesa', partes: [{ nome: 'Base de mesa', cor: '#ffffff', malha: tetraedro(0) }] },
  ])
  const doc = new DOMParser().parseFromString(strFromU8(unzipSync(zip)['3D/3dmodel.model']), 'application/xml')
  const objetos = [...doc.getElementsByTagName('object')]
  const porNome = Object.fromEntries(objetos.map((o) => [o.getAttribute('name'), o]))
  expect(objetos.map((o) => o.getAttribute('name'))).toEqual(['Cor 1 (base)', 'Cor 2', 'Placa', 'Base de mesa', 'Base de mesa'])
  expect(new Set(objetos.map((o) => o.getAttribute('id'))).size).toBe(5)
  expect(objetos.slice(0, 2).map((o) => o.getAttribute('pindex'))).toEqual(['0', '1'])
  expect(objetos[3].getAttribute('pindex')).toBe('2')

  const componentes = (o: Element) => [...o.getElementsByTagName('component')].map((c) => c.getAttribute('objectid'))
  expect(componentes(porNome['Placa'])).toEqual([objetos[0].getAttribute('id'), objetos[1].getAttribute('id')])
  expect(componentes(objetos[4])).toEqual([objetos[3].getAttribute('id')])

  const itens = [...doc.getElementsByTagName('item')].map((i) => i.getAttribute('objectid'))
  expect(itens).toEqual([objetos[2].getAttribute('id'), objetos[4].getAttribute('id')])
})
