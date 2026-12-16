import type { MatrizQR } from '../qr/matriz.ts'

export function QrSvg({ matriz }: { matriz: MatrizQR }) {
  let caminho = ''
  matriz.modulos.forEach((linha, y) =>
    linha.forEach((escuro, x) => {
      if (escuro) caminho += `M${x} ${y}h1v1h-1z`
    }),
  )
  return (
    <svg
      viewBox={`0 0 ${matriz.lado} ${matriz.lado}`}
      shapeRendering="crispEdges"
      className="aspect-square w-full max-w-72"
      role="img"
      aria-label="QR code"
    >
      <rect width={matriz.lado} height={matriz.lado} fill="#fff" />
      <path d={caminho} fill="#000" />
    </svg>
  )
}
