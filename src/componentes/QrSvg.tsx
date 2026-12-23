import { caminhoQR } from '../exportar/imagemQR.ts'
import type { MatrizQR } from '../qr/matriz.ts'

export function QrSvg({ matriz }: { matriz: MatrizQR }) {
  return (
    <svg
      viewBox={`0 0 ${matriz.lado} ${matriz.lado}`}
      shapeRendering="crispEdges"
      className="aspect-square w-full max-w-72"
      role="img"
      aria-label="QR code"
    >
      <rect width={matriz.lado} height={matriz.lado} fill="#fff" />
      <path d={caminhoQR(matriz)} fill="#000" />
    </svg>
  )
}
