import { tiposQR, type Campo } from '../qr/catalogo.ts'
import type { ConteudoQR } from './useConteudoQR.ts'

const estiloEntrada = 'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2'

/** Escolha do tipo de QR e os campos daquele tipo. */
export function CamposQR({ conteudo }: { conteudo: ConteudoQR }) {
  const { tipo, valores, escolherTipo, mudar } = conteudo
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="text-sm font-medium">Tipo de QR</span>
        <select className={estiloEntrada} value={tipo.id} onChange={(e) => escolherTipo(e.target.value)}>
          {tiposQR.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nome}
            </option>
          ))}
        </select>
      </label>
      {tipo.campos.map((c) => (
        <CampoForm key={`${tipo.id}-${c.nome}`} campo={c} valor={valores[c.nome] ?? ''} mudar={mudar} />
      ))}
    </div>
  )
}

function CampoForm({ campo, valor, mudar }: { campo: Campo; valor: string; mudar: (n: string, v: string) => void }) {
  if (campo.tipo === 'caixa') {
    return (
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={valor === 'sim'} onChange={(e) => mudar(campo.nome, e.target.checked ? 'sim' : '')} />
        <span className="text-sm font-medium">{campo.rotulo}</span>
      </label>
    )
  }
  return (
    <label className="block">
      <span className="text-sm font-medium">{campo.rotulo}</span>
      {campo.tipo === 'selecao' ? (
        <select className={estiloEntrada} value={valor} onChange={(e) => mudar(campo.nome, e.target.value)}>
          {campo.opcoes?.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.rotulo}
            </option>
          ))}
        </select>
      ) : campo.tipo === 'area' ? (
        <textarea className={estiloEntrada} rows={3} value={valor} onChange={(e) => mudar(campo.nome, e.target.value)} />
      ) : (
        <input
          className={estiloEntrada}
          value={valor}
          placeholder={campo.dica}
          onChange={(e) => mudar(campo.nome, e.target.value)}
        />
      )}
    </label>
  )
}
