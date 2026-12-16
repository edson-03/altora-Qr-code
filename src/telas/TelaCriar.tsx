import { useMemo, useState } from 'react'
import { Plaquinha } from '../componentes/Plaquinha.tsx'
import { QrSvg } from '../componentes/QrSvg.tsx'
import { tiposQR, valoresIniciais, type Campo } from '../qr/catalogo.ts'
import { gerarMatriz } from '../qr/matriz.ts'

const estiloEntrada = 'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2'

export function TelaCriar() {
  const [tipo, setTipo] = useState(tiposQR[0])
  const [valores, setValores] = useState(() => valoresIniciais(tiposQR[0]))

  const resultado = tipo.gerar(valores)
  const texto = resultado.ok ? resultado.texto : null
  const matriz = useMemo(() => (texto ? gerarMatriz(texto) : null), [texto])

  const escolherTipo = (id: string) => {
    const novo = tiposQR.find((t) => t.id === id) ?? tiposQR[0]
    setTipo(novo)
    setValores(valoresIniciais(novo))
  }
  const mudar = (nome: string, valor: string) => setValores((v) => ({ ...v, [nome]: valor }))

  const preenchido = tipo.campos.some((c) => c.tipo !== 'selecao' && c.tipo !== 'caixa' && valores[c.nome])

  return (
    <section>
      <h2 className="text-xl font-semibold">Criar</h2>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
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

        <div className="flex flex-col items-center gap-3">
          {matriz ? (
            <>
              <QrSvg matriz={matriz} />
              <p className="w-full break-all rounded-md bg-slate-100 p-2 font-mono text-xs">
                {texto}
              </p>
            </>
          ) : (
            preenchido && !resultado.ok && (
              <p role="alert" className="w-full rounded-md bg-red-50 p-3 text-sm text-red-800">
                {resultado.erro}
              </p>
            )
          )}
        </div>
      </div>
      <Plaquinha matriz={matriz} />
    </section>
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
