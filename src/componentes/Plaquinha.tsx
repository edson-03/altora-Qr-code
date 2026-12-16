import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react'
import type { EstadoPlaquinha } from '../dados/projetos.ts'
import { arquivo3MF } from '../exportar/tresmf.ts'
import { stlBinario } from '../exportar/stl.ts'
import { gerarPlacaNoWorker } from '../geometria/cliente.ts'
import { avisosDeCor, pesoPLA } from '../geometria/cores.ts'
import { lerNumero, semaforo, tamanhoModulo, validarParametros } from '../geometria/medidas.ts'
import { LETRA_MINIMA, type Placa } from '../geometria/placa.ts'
import type { MatrizQR } from '../qr/matriz.ts'
import { Previa3D } from './Previa3D.tsx'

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

function baixarArquivo(dados: BlobPart, nome: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([dados], { type: tipo }))
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.click()
  URL.revokeObjectURL(url)
}

/** Controles da plaquinha. O estado (medidas e cores) fica com a tela, para poder ser salvo. */
export function Plaquinha({
  matriz,
  estado,
  mudarEstado,
}: {
  matriz: MatrizQR | null
  estado: EstadoPlaquinha
  mudarEstado: Dispatch<SetStateAction<EstadoPlaquinha>>
}) {
  const { campos, corBase, corQR } = estado
  const setCorBase = (cor: string) => mudarEstado((e) => ({ ...e, corBase: cor }))
  const setCorQR = (cor: string) => mudarEstado((e) => ({ ...e, corQR: cor }))
  const [placa, setPlaca] = useState<Placa | null>(null)
  const [gerando, setGerando] = useState(false)
  const [erroGeracao, setErroGeracao] = useState<string | null>(null)

  const parametros = {
    largura: lerNumero(campos.largura),
    espessura: lerNumero(campos.espessura),
    relevo: lerNumero(campos.relevo),
    texto: campos.texto,
  }
  const erros = validarParametros(parametros)
  const modulo = matriz && Number.isFinite(parametros.largura) ? tamanhoModulo(parametros.largura, matriz.lado) : NaN
  const cor = Number.isFinite(modulo) ? semaforo(modulo) : null
  const avisosCor = avisosDeCor(corBase, corQR)

  // Gera a peça no worker cerca de meio segundo depois da última alteração.
  useEffect(() => {
    const p = {
      largura: lerNumero(campos.largura),
      espessura: lerNumero(campos.espessura),
      relevo: lerNumero(campos.relevo),
      texto: campos.texto,
    }
    if (!matriz || validarParametros(p).length) {
      setPlaca(null)
      setGerando(false)
      return
    }
    setGerando(true)
    let cancelado = false
    const espera = setTimeout(async () => {
      const r = await gerarPlacaNoWorker({ matriz, parametros: p })
      if (cancelado) return
      setGerando(false)
      if (r.ok) {
        setPlaca(r.placa)
        setErroGeracao(null)
      } else {
        setPlaca(null)
        setErroGeracao(r.erro)
      }
    }, 500)
    return () => {
      cancelado = true
      clearTimeout(espera)
    }
  }, [matriz, campos.largura, campos.espessura, campos.relevo, campos.texto])

  const partesPrevia = useMemo(
    () =>
      placa
        ? [
            { malha: placa.partes.base.malha, cor: corBase },
            { malha: placa.partes.qr.malha, cor: corQR },
          ]
        : [],
    [placa, corBase, corQR],
  )

  const mudar = (nome: keyof typeof campos, valor: string) => mudarEstado((e) => ({ ...e, campos: { ...e.campos, [nome]: valor } }))
  const nomeArquivo = `plaquinha-${fmt(parametros.largura, 0)}mm`
  const pronto = placa && !gerando

  return (
    <section className="mt-8 border-t border-slate-200 pt-6">
      <h3 className="text-lg font-semibold">Plaquinha 3D</h3>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Numero rotulo="Largura (mm)" valor={campos.largura} mudar={(v) => mudar('largura', v)} />
            <Numero rotulo="Espessura da base (mm)" valor={campos.espessura} mudar={(v) => mudar('espessura', v)} />
            <Numero rotulo="Relevo (mm)" valor={campos.relevo} mudar={(v) => mudar('relevo', v)} />
          </div>
          <label className="mt-4 block">
            <span className="text-sm font-medium">Texto embaixo do QR (opcional)</span>
            <input className={estiloEntrada} value={campos.texto} onChange={(e) => mudar('texto', e.target.value)} />
          </label>
          <div className="mt-4 flex gap-6">
            <Cor rotulo="Cor da base" valor={corBase} mudar={setCorBase} />
            <Cor rotulo="Cor do QR" valor={corQR} mudar={setCorQR} />
          </div>

          {cor && (
            <p className={`mt-4 rounded-md p-3 text-sm ${corSemaforo[cor]}`}>
              Módulo: <strong>{fmt(modulo)} mm</strong> ({matriz?.lado} módulos com a margem) — {textoSemaforo[cor]}.
            </p>
          )}
          <Lista itens={erros} estilo="bg-red-50 text-red-800" papel="alert" />
          <Lista itens={avisosCor} estilo="bg-yellow-50 text-yellow-900" papel="status" />
          {erroGeracao && (
            <p role="alert" className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-800">
              {erroGeracao}
            </p>
          )}
        </div>

        <div>
          {placa ? (
            <Previa3D partes={partesPrevia} />
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center rounded-md bg-slate-100 text-sm text-slate-500">
              {gerando ? 'Gerando a peça…' : 'Preencha o QR e as medidas para ver a prévia.'}
            </div>
          )}
          {placa && (
            <div className="mt-3 space-y-1 text-sm">
              <p>
                Medidas: {fmt(placa.medidas.largura)} × {fmt(placa.medidas.altura)} × {fmt(placa.medidas.espessuraTotal)} mm
                {gerando && ' (atualizando…)'}
              </p>
              <p>
                Peso estimado em PLA: <strong>{fmt(pesoPLA(placa.volume), 1)} g</strong> (base{' '}
                {fmt(pesoPLA(placa.partes.base.volume), 1)} g + QR {fmt(pesoPLA(placa.partes.qr.volume), 1)} g, peça maciça)
              </p>
              {placa.alturaLetra !== null && placa.alturaLetra < LETRA_MINIMA && (
                <p className="rounded-md bg-yellow-50 p-2 text-yellow-900">
                  A letra ficou com {fmt(placa.alturaLetra, 1)} mm, abaixo de {LETRA_MINIMA} mm: encurte o texto ou aumente a
                  largura.
                </p>
              )}
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={!pronto}
              onClick={() =>
                placa &&
                baixarArquivo(
                  arquivo3MF([
                    {
                      nome: 'Plaquinha',
                      partes: [
                        { nome: 'Base', cor: corBase, malha: placa.partes.base.malha },
                        { nome: 'QR', cor: corQR, malha: placa.partes.qr.malha },
                      ],
                    },
                  ]),
                  `${nomeArquivo}.3mf`,
                  'model/3mf',
                )
              }
              className="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-40"
            >
              Baixar 3MF (2 cores)
            </button>
            <button
              type="button"
              disabled={!pronto}
              onClick={() => placa && baixarArquivo(stlBinario(placa.malha), `${nomeArquivo}.stl`, 'model/stl')}
              className="rounded-md border border-slate-900 px-4 py-2 disabled:opacity-40"
            >
              Baixar STL (1 peça)
            </button>
          </div>
        </div>
      </div>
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

function Cor({ rotulo, valor, mudar }: { rotulo: string; valor: string; mudar: (v: string) => void }) {
  return (
    <label className="flex items-center gap-2">
      <input type="color" value={valor} onChange={(e) => mudar(e.target.value)} className="h-9 w-12 rounded border border-slate-300" />
      <span className="text-sm font-medium">{rotulo}</span>
    </label>
  )
}

function Lista({ itens, estilo, papel }: { itens: string[]; estilo: string; papel: 'alert' | 'status' }) {
  if (!itens.length) return null
  return (
    <ul role={papel} className={`mt-4 list-disc rounded-md p-3 pl-8 text-sm ${estilo}`}>
      {itens.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  )
}
