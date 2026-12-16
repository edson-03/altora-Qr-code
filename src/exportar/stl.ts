import type { Malha } from '../geometria/placa.ts'

/** STL binário: cabeçalho de 80 bytes, quantidade de triângulos e 50 bytes por triângulo. */
export function stlBinario({ vertices, triangulos }: Malha): ArrayBuffer {
  const n = triangulos.length / 3
  const buffer = new ArrayBuffer(84 + 50 * n)
  const dv = new DataView(buffer)
  const cabecalho = 'Gerador de placas QR 3D - mm'
  for (let i = 0; i < cabecalho.length; i++) dv.setUint8(i, cabecalho.charCodeAt(i))
  dv.setUint32(80, n, true)

  let o = 84
  for (let t = 0; t < n; t++) {
    const p = [0, 1, 2].map((k) => {
      const v = triangulos[t * 3 + k] * 3
      return [vertices[v], vertices[v + 1], vertices[v + 2]]
    })
    const u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]]
    const w = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]]
    const nx = u[1] * w[2] - u[2] * w[1]
    const ny = u[2] * w[0] - u[0] * w[2]
    const nz = u[0] * w[1] - u[1] * w[0]
    const tam = Math.hypot(nx, ny, nz) || 1
    for (const valor of [nx / tam, ny / tam, nz / tam, ...p[0], ...p[1], ...p[2]]) {
      dv.setFloat32(o, valor, true)
      o += 4
    }
    o += 2 // atributo, sempre 0
  }
  return buffer
}
