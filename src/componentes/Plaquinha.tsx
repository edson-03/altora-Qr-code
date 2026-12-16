import { useState } from 'react'
import { gerarPlacaNoWorker } from '../geometria/cliente.ts'
import { lerNumero, PADRAO, semaforo, tamanhoModulo, validarParametros } from '../geometria/medidas.ts'
import { LETRA_MINIMA } from '../geometria/placa.ts'
import type { MatrizQR } from '../qr/matriz.ts'

const estiloEntrada = 'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2'
const fmt = (n: number, casas = 2) => n.toFixed(casas).replace('.', ',')
const corSemaforo = {
  verde: 'bg-green-100 text-green-900',
  amarelo: 'bg-yellow-100 text-yellow-900',
  vermelho: 'bg-red-100 text-red-900',
}
const textoSemaforo = {
  verde: 'bom para imprimir',
  amarelo: 'pode falhar na leitura; aumente a largura se puder',
  vermelho: 'pequeno demais; aumente a largura ou encurte o conteúdo',
}

export function Plaquinha({ matriz }: { matriz: MatrizQR | null }) {
  const [campos, setCampos] = useState({
    largura: fmt(PADRAO.largura, 0),
    espessura: fmt(PADRAO.espessura, 0),
    relevo: fmt(PADRAO.relevo, 1),
    texto: '',
  })
  const [gerando, setGerando] = useState(false)
  const [mensagem, setMensagem] = useState<{ tipo: 'erro' | 'ok' | 'aviso'; texto: string } | null>(null)

  const parametros = {
    largura: lerNumero(campos.largura),
    espessura: lerNumero(campos.espessura),
    relevo: lerNumero(campos.relevo),
    texto: campos.texto,
  }
  const erros = validarParametros(parametros)
  const modulo = matriz && Number.isFinite(parametros.largura) ? tamanhoModulo(parametros.largura, matriz.lado) : NaN
  const cor = Number.isFinite(modulo) ? semaforo(modulo) : null

  const mudar = (nome: keyof typeof campos, valor: string) => {
    setCampos((c) => ({ ...c, [nome]: valor }))
    setMensagem(null)
  }

  const baixar = async () => {
    if (!matriz) return
    setGerando(true)
    setMensagem(null)
    const r = await gerarPlacaNoWorker({ matriz, parametros })
    setGerando(false)
    if (!r.ok) {
      setMensagem({ tipo: 'erro', texto: r.erro })
      return
    }
    const url = URL.createObjectURL(new Blob([r.stl], { type: 'model/stl' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `plaquinha-${fmt(parametros.largura, 0)}mm.stl`
    a.click()
    URL.revokeObjectURL(url)

    const { largura, altura, espessuraTotal } = r.medidas
    let texto = `STL gerado: ${fmt(largura)} × ${fmt(altura)} × ${fmt(espessuraTotal)} mm.`
    if (r.alturaLetra !== null && r.alturaLetra < LETRA_MINIMA) {
      texto += ` A letra ficou com ${fmt(r.alturaLetra, 1)} mm, abaixo de ${LETRA_MINIMA} mm: encurte o texto ou aumente a largura.`
      setMensagem({ tipo: 'aviso', texto })
    } else {
      setMensagem({ tipo: 'ok', texto })
    }
  }

  return (
    <section className="mt-8 border-t border-slate-200 pt-6">
      <h3 className="text-lg font-semibold">Plaquinha 3D</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Numero rotulo="Largura (mm)" valor={campos.largura} mudar={(v) => mudar('largura', v)} />
        <Numero rotulo="Espessura da base (mm)" valor={campos.espessura} mudar={(v) => mudar('espessura', v)} />
        <Numero rotulo="Relevo (mm)" valor={campos.relevo} mudar={(v) => mudar('relevo', v)} />
      </div>
      <label className="mt-4 block">
        <span className="text-sm font-medium">Texto embaixo do QR (opcional)</span>
        <input className={estiloEntrada} value={campos.texto} onChange={(e) => mudar('texto', e.target.value)} />
      </label>

      {cor && (
        <p className={`mt-4 rounded-md p-3 text-sm ${corSemaforo[cor]}`}>
          Módulo: <strong>{fmt(modulo)} mm</strong> ({matriz?.lado} módulos com a margem) — {textoSemaforo[cor]}.
        </p>
      )}
      {erros.length > 0 && (
        <ul role="alert" className="mt-4 list-disc rounded-md bg-red-50 p-3 pl-8 text-sm text-red-800">
          {erros.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={baixar}
        disabled={!matriz || erros.length > 0 || gerando}
        className="mt-4 rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-40"
      >
        {gerando ? 'Gerando…' : 'Baixar STL'}
      </button>

      {mensagem && (
        <p
          role={mensagem.tipo === 'erro' ? 'alert' : 'status'}
          className={`mt-3 rounded-md p-3 text-sm ${
            mensagem.tipo === 'erro' ? 'bg-red-50 text-red-800' : mensagem.tipo === 'aviso' ? 'bg-yellow-50 text-yellow-900' : 'bg-green-50 text-green-900'
          }`}
        >
          {mensagem.texto}
        </p>
      )}
    </section>
  )
}

function Numero({ rotulo, valor, mudar }: { rotulo: string; valor: string; mudar: (v: string) => void }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{rotulo}</span>
      <input className={estiloEntrada} inputMode="decimal" value={valor} onChange={(e) => mudar(e.target.value)} />
    </label>
  )
}
