/** Botão com a cor, o nome e o código, que abre o seletor de cores do sistema. */
export function CampoCor({ rotulo, valor, mudar }: { rotulo: string; valor: string; mudar: (cor: string) => void }) {
  return (
    <label className="relative flex min-h-alvo cursor-pointer items-center gap-2 rounded-controle border border-contorno bg-superficie py-1 pr-3 pl-2 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-marca">
      <span className="size-6 shrink-0 rounded-full border border-contorno" style={{ background: valor }} aria-hidden="true" />
      <span className="text-sm font-semibold">{rotulo}</span>
      <span className="ml-auto font-mono text-sm text-tinta-suave" aria-hidden="true">
        {valor}
      </span>
      <input
        type="color"
        value={valor}
        onChange={(e) => mudar(e.target.value)}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </label>
  )
}
