import { strToU8, zipSync } from 'fflate'
import type { Malha } from '../geometria/placa.ts'

export type ParteTresMF = { nome: string; cor: string; malha: Malha }

const TIPOS = `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>
</Types>
`

const RELACOES = `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>
</Relationships>
`

const escapar = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const num = (n: number) => String(Number(n.toFixed(5)))

/**
 * Monta o XML do modelo: um objeto de malha por parte e um objeto que junta todas como componentes,
 * para o fatiador abrir como um objeto só com várias partes.
 */
export function modeloXML(nomeObjeto: string, partes: ParteTresMF[]): string {
  const linhas: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<model unit="millimeter" xml:lang="pt-BR" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">',
    `  <metadata name="Title">${escapar(nomeObjeto)}</metadata>`,
    '  <resources>',
    '    <basematerials id="1">',
    ...partes.map((p) => `      <base name="${escapar(p.nome)}" displaycolor="${p.cor.toUpperCase()}FF"/>`),
    '    </basematerials>',
  ]
  partes.forEach((p, i) => {
    const { vertices, triangulos } = p.malha
    linhas.push(`    <object id="${i + 2}" type="model" name="${escapar(p.nome)}" pid="1" pindex="${i}">`, '      <mesh>', '        <vertices>')
    for (let v = 0; v < vertices.length; v += 3) {
      linhas.push(`          <vertex x="${num(vertices[v])}" y="${num(vertices[v + 1])}" z="${num(vertices[v + 2])}"/>`)
    }
    linhas.push('        </vertices>', '        <triangles>')
    for (let t = 0; t < triangulos.length; t += 3) {
      linhas.push(`          <triangle v1="${triangulos[t]}" v2="${triangulos[t + 1]}" v3="${triangulos[t + 2]}"/>`)
    }
    linhas.push('        </triangles>', '      </mesh>', '    </object>')
  })
  const idJunto = partes.length + 2
  linhas.push(
    `    <object id="${idJunto}" type="model" name="${escapar(nomeObjeto)}">`,
    '      <components>',
    ...partes.map((_, i) => `        <component objectid="${i + 2}"/>`),
    '      </components>',
    '    </object>',
    '  </resources>',
    '  <build>',
    `    <item objectid="${idJunto}"/>`,
    '  </build>',
    '</model>',
    '',
  )
  return linhas.join('\n')
}

/** Arquivo 3MF (ZIP) pronto para salvar. */
export function arquivo3MF(nomeObjeto: string, partes: ParteTresMF[]): Uint8Array<ArrayBuffer> {
  // O fflate cria o ZIP num ArrayBuffer comum; o tipo dele só não diz isso.
  return zipSync({
    '[Content_Types].xml': strToU8(TIPOS),
    '_rels/.rels': strToU8(RELACOES),
    '3D/3dmodel.model': strToU8(modeloXML(nomeObjeto, partes)),
  }) as Uint8Array<ArrayBuffer>
}
