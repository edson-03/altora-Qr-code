import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { CampoNumero } from '../componentes/CampoNumero.tsx'
import { CamposQR } from '../componentes/CamposQR.tsx'
import { Previa3D } from '../componentes/Previa3D.tsx'
import { useConteudoQR } from '../componentes/useConteudoQR.ts'
import { VistaCima } from '../componentes/VistaCima.tsx'
import { SalvarProjeto } from '../componentes/SalvarProjeto.tsx'
import { lerMesa } from '../dados/configuracoes.ts'
import { completarConfigPlaca, type Projeto } from '../dados/projetos.ts'
import { arquivo3MF } from '../exportar/tresmf.ts'
import { gerarPlacaEditorNoWorker } from '../geometria/cliente.ts'
import { avisosDeCor, pesoPLA } from '../geometria/cores.ts'
import {
  CONFIG_PADRAO,
  SUPORTE,
  validarConfig,
  type ConfigPlaca,
  type ElementoTexto,
  type IndiceCor,
  type TipoFormato,
} from '../geometria/editor.ts'
import { avisosLayout } from '../geometria/layout.ts'
import { semaforo } from '../geometria/medidas.ts'
import { LETRA_MINIMA } from '../geometria/placa.ts'
import type { PlacaEditor } from '../geometria/placaEditor.ts'
import { lerIconeSVG } from '../geometria/svg.ts'

const estiloEntrada = 'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2'
const fmt = (n: number, casas = 2) => n.toFixed(casas).replace('.', ',')
const textoSemaforo = {
  verde: 'bom para imprimir',
  amarelo: 'pode falhar na leitura; aumente o QR se puder',
  vermelho: 'pequeno demais; aumente o QR ou encurte o conteúdo',
}

function baixarArquivo(dados: BlobPart, nome: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([dados], { type: tipo }))
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.click()
  URL.revokeObjectURL(url)
}

type ProjetoPlaca = Extract<Projeto, { tipo: 'placa' }>

export function TelaPlacas({ projeto, aoSalvar }: { projeto: ProjetoPlaca | null; aoSalvar: (p: Projeto) => void }) {
  const conteudo = useConteudoQR(projeto?.config.conteudo)
  const [config, setConfig] = useState<ConfigPlaca>(() => (projeto ? completarConfigPlaca(projeto.config.placa) : CONFIG_PADRAO))
  const [mesa] = useState(lerMesa)
  const [placa, setPlaca] = useState<PlacaEditor | null>(null)
  const [gerando, setGerando] = useState(false)
  const [erroGeracao, setErroGeracao] = useState<string | null>(null)

  const matriz = config.qr.ativo ? conteudo.matriz : null
  const icone = useMemo(() => (config.icone.svg ? lerIconeSVG(config.icone.svg) : null), [config.icone.svg])
  const iconeOk = icone && !('erro' in icone) ? icone : null
  const erros = validarConfig(config)

  const mudar = (patch: Partial<ConfigPlaca>) => setConfig((c) => ({ ...c, ...patch }))
  const mudarElem = <K extends 'titulo' | 'subtitulo' | 'qr' | 'icone' | 'furo' | 'nfc' | 'suporte'>(nome: K, patch: Partial<ConfigPlaca[K]>) =>
    setConfig((c) => ({ ...c, [nome]: { ...c[nome], ...patch } }))

  // Gera a peça no worker cerca de meio segundo depois da última alteração.
  useEffect(() => {
    if (validarConfig(config).length) {
      setPlaca(null)
      setGerando(false)
      return
    }
    setGerando(true)
    let cancelado = false
    const espera = setTimeout(async () => {
      const r = await gerarPlacaEditorNoWorker({ config, matriz, icone: config.icone.ativo ? iconeOk : null })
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
  }, [config, matriz, iconeOk])

  const partesPrevia = useMemo(
    () =>
      placa
        ? [
            ...placa.partes.map((p) => ({ malha: p.malha, cor: config.cores[p.indiceCor] })),
            ...(placa.suporte ? [{ malha: placa.suporte.malha, cor: config.cores[0] }] : []),
          ]
        : [],
    [placa, config.cores],
  )

  const avisos: string[] = []
  if (placa) avisos.push(...avisosLayout(config.formato, placa.caixas, mesa, config.suporte.ativo))
  if (config.qr.ativo) avisos.push(...avisosDeCor(config.cores[0], config.cores[config.qr.cor]))
  for (const nome of ['titulo', 'subtitulo'] as const) {
    const t = config[nome]
    if (t.ativo && t.texto.trim() && t.altura < LETRA_MINIMA) {
      avisos.push(`${nome === 'titulo' ? 'Título' : 'Subtítulo'}: letra menor que ${LETRA_MINIMA} mm pode sair ilegível.`)
    }
  }
  if (iconeOk) avisos.push(...iconeOk.avisos)
  if (config.qr.ativo && !conteudo.matriz) avisos.push('Preencha o conteúdo do QR para ele aparecer na placa.')

  const corSemaforo = placa?.moduloQR ? semaforo(placa.moduloQR) : null
  const pronto = placa && !gerando

  const enviarIcone = async (arquivo: File | undefined) => {
    if (!arquivo) return
    mudarElem('icone', { svg: await arquivo.text(), ativo: true })
  }

  return (
    <section>
      <h2 className="text-xl font-semibold">Placas</h2>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <Bloco titulo="Formato" aberto>
            <label className="block">
              <span className="text-sm font-medium">Formato</span>
              <select
                className={estiloEntrada}
                value={config.formato.tipo}
                onChange={(e) => mudar({ formato: { ...config.formato, tipo: e.target.value as TipoFormato } })}
              >
                <option value="retangulo">Retângulo com cantos arredondados</option>
                <option value="quadrado">Quadrado</option>
                <option value="circulo">Círculo</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <CampoNumero
                key={`l-${config.formato.tipo}`}
                rotulo={config.formato.tipo === 'circulo' ? 'Diâmetro (mm)' : config.formato.tipo === 'quadrado' ? 'Lado (mm)' : 'Largura (mm)'}
                valor={config.formato.largura}
                mudar={(v) => mudar({ formato: { ...config.formato, largura: v } })}
              />
              {config.formato.tipo === 'retangulo' && (
                <CampoNumero rotulo="Altura (mm)" valor={config.formato.altura} mudar={(v) => mudar({ formato: { ...config.formato, altura: v } })} />
              )}
              {config.formato.tipo !== 'circulo' && (
                <CampoNumero rotulo="Raio do canto (mm)" valor={config.formato.raio} mudar={(v) => mudar({ formato: { ...config.formato, raio: v } })} />
              )}
              <CampoNumero rotulo="Espessura da base (mm)" valor={config.espessura} mudar={(v) => mudar({ espessura: v })} />
              <CampoNumero rotulo="Relevo (mm)" valor={config.relevo} mudar={(v) => mudar({ relevo: v })} />
            </div>
          </Bloco>

          <Bloco titulo="Cores">
            <div className="grid grid-cols-2 gap-3">
              {config.cores.map((cor, i) => (
                <label key={i} className="flex items-center gap-2">
                  <input
                    type="color"
                    value={cor}
                    onChange={(e) => {
                      const cores = [...config.cores] as ConfigPlaca['cores']
                      cores[i] = e.target.value
                      mudar({ cores })
                    }}
                    className="h-9 w-12 rounded border border-slate-300"
                  />
                  <span className="text-sm font-medium">Cor {i + 1}{i === 0 && ' (base)'}</span>
                </label>
              ))}
            </div>
          </Bloco>

          <Bloco titulo="QR">
            <Ativo valor={config.qr.ativo} mudar={(ativo) => mudarElem('qr', { ativo })} />
            <CamposQR conteudo={conteudo} />
            {conteudo.preenchido && !conteudo.resultado.ok && (
              <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
                {conteudo.resultado.erro}
              </p>
            )}
            <Posicao elem={config.qr} mudar={(p) => mudarElem('qr', p)} />
            <div className="grid grid-cols-2 gap-3">
              <CampoNumero rotulo="Tamanho com a margem (mm)" valor={config.qr.tamanho} mudar={(tamanho) => mudarElem('qr', { tamanho })} />
              <EscolhaCor cores={config.cores} valor={config.qr.cor} mudar={(cor) => mudarElem('qr', { cor })} />
            </div>
          </Bloco>

          <EditorTexto titulo="Título" elem={config.titulo} cores={config.cores} mudar={(p) => mudarElem('titulo', p)} />
          <EditorTexto titulo="Subtítulo" elem={config.subtitulo} cores={config.cores} mudar={(p) => mudarElem('subtitulo', p)} />

          <Bloco titulo="Ícone">
            <Ativo valor={config.icone.ativo} mudar={(ativo) => mudarElem('icone', { ativo })} />
            <label className="block">
              <span className="text-sm font-medium">Arquivo SVG</span>
              <input type="file" accept=".svg,image/svg+xml" className="mt-1 block w-full text-sm" onChange={(e) => enviarIcone(e.target.files?.[0])} />
            </label>
            {icone && 'erro' in icone && (
              <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
                {icone.erro}
              </p>
            )}
            <Posicao elem={config.icone} mudar={(p) => mudarElem('icone', p)} />
            <div className="grid grid-cols-2 gap-3">
              <CampoNumero rotulo="Largura (mm)" valor={config.icone.largura} mudar={(largura) => mudarElem('icone', { largura })} />
              <EscolhaCor cores={config.cores} valor={config.icone.cor} mudar={(cor) => mudarElem('icone', { cor })} />
            </div>
          </Bloco>

          <Bloco titulo="Furo">
            <Ativo valor={config.furo.ativo} mudar={(ativo) => mudarElem('furo', { ativo })} rotulo="Fazer furo para pendurar" />
            <Posicao elem={config.furo} mudar={(p) => mudarElem('furo', p)} />
            <CampoNumero rotulo="Diâmetro (mm)" valor={config.furo.diametro} mudar={(diametro) => mudarElem('furo', { diametro })} />
          </Bloco>

          <Bloco titulo="Base de mesa">
            <Ativo valor={config.suporte.ativo} mudar={(ativo) => mudarElem('suporte', { ativo })} rotulo="Gerar base de mesa (peça separada)" />
            <p className="text-sm text-slate-600">
              Bloco com rasgo inclinado {SUPORTE.inclinacao}° onde a placa encaixa em pé. O rasgo tem a espessura da base mais{' '}
              {fmt(SUPORTE.folga, 1)} mm de folga e {SUPORTE.rasgo} mm de fundo. Sai no mesmo 3MF, ao lado da placa, na cor 1.
            </p>
          </Bloco>

          <Bloco titulo="NFC">
            <Ativo valor={config.nfc.ativo} mudar={(ativo) => mudarElem('nfc', { ativo })} rotulo="Cavidade interna para chip NFC" />
            <div className="grid grid-cols-2 gap-3">
              <CampoNumero rotulo="Diâmetro do chip (mm)" valor={config.nfc.diametro} mudar={(diametro) => mudarElem('nfc', { diametro })} />
              <CampoNumero rotulo="Folga no diâmetro (mm)" valor={config.nfc.folga} mudar={(folga) => mudarElem('nfc', { folga })} />
              <CampoNumero rotulo="Espessura do chip (mm)" valor={config.nfc.espessura} mudar={(espessura) => mudarElem('nfc', { espessura })} />
              <CampoNumero rotulo="Altura da camada (mm)" valor={config.nfc.camada} mudar={(camada) => mudarElem('nfc', { camada })} />
            </div>
            <Posicao elem={config.nfc} mudar={(p) => mudarElem('nfc', p)} />
          </Bloco>
        </div>

        <div className="space-y-4">
          <VistaCima
            formato={config.formato}
            caixas={placa?.caixas ?? {}}
            circulos={[
              ...(config.furo.ativo ? [{ x: config.furo.x, y: config.furo.y, r: config.furo.diametro / 2, rotulo: 'Furo' }] : []),
              ...(placa?.nfc ? [{ x: config.nfc.x, y: config.nfc.y, r: placa.nfc.diametroCavidade / 2, rotulo: 'NFC (interno)' }] : []),
            ]}
          />
          {placa ? (
            <Previa3D partes={partesPrevia} />
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center rounded-md bg-slate-100 text-sm text-slate-500">
              {gerando ? 'Gerando a peça…' : 'Corrija as medidas para ver a prévia.'}
            </div>
          )}

          <Lista itens={erros} estilo="bg-red-50 text-red-800" papel="alert" />
          {erroGeracao && (
            <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
              {erroGeracao}
            </p>
          )}
          <Lista itens={avisos} estilo="bg-yellow-50 text-yellow-900" papel="status" />

          {placa && (
            <div className="space-y-1 text-sm">
              <p>
                Medidas: {fmt(placa.medidas.largura)} × {fmt(placa.medidas.altura)} × {fmt(placa.medidas.espessuraTotal)} mm
                {gerando && ' (atualizando…)'}
              </p>
              <p>
                Peso estimado em PLA: <strong>{fmt(pesoPLA(placa.volume + (placa.suporte?.volume ?? 0)), 1)} g</strong> (
                {[
                  ...placa.partes.map((p) => `${p.nome}: ${fmt(pesoPLA(p.volume), 1)} g`),
                  ...(placa.suporte ? [`Base de mesa: ${fmt(pesoPLA(placa.suporte.volume), 1)} g`] : []),
                ].join(' · ')}
                )
              </p>
              {placa.nfc && (
                <div className="rounded-md bg-blue-50 p-3 text-blue-950">
                  <p>
                    <strong>Pausa para o NFC:</strong> pausar depois da camada que termina em{' '}
                    <strong>{fmt(placa.nfc.z1)} mm</strong> (camada nº {placa.nfc.camadaPausa}, com camadas de {fmt(config.nfc.camada)} mm).
                    Coloque o chip na cavidade e continue.
                  </p>
                  <p className="mt-1">
                    Cavidade: {fmt(placa.nfc.diametroCavidade)} mm de diâmetro, de {fmt(placa.nfc.z0)} a {fmt(placa.nfc.z1)} mm de altura.
                  </p>
                  <p className="mt-1 text-xs">
                    A conta supõe a primeira camada com a mesma altura das outras. Se no fatiador ela for diferente, confira a altura da
                    pausa lá.
                  </p>
                </div>
              )}
              {placa.moduloQR && corSemaforo && (
                <p>
                  Módulo do QR: <strong>{fmt(placa.moduloQR)} mm</strong> — {textoSemaforo[corSemaforo]}.
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={!pronto}
            onClick={() =>
              placa &&
              baixarArquivo(
                arquivo3MF([
                  { nome: 'Placa', partes: placa.partes.map((p) => ({ nome: p.nome, cor: config.cores[p.indiceCor], malha: p.malha })) },
                  ...(placa.suporte
                    ? [{ nome: 'Base de mesa', partes: [{ nome: 'Base de mesa', cor: config.cores[0], malha: placa.suporte.malha }] }]
                    : []),
                ]),
                `placa-${fmt(placa.medidas.largura, 0)}x${fmt(placa.medidas.altura, 0)}mm.3mf`,
                'model/3mf',
              )
            }
            className="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-40"
          >
            Baixar 3MF ({placa?.partes.length ?? 0} {placa?.partes.length === 1 ? 'cor' : 'cores'})
          </button>
          <SalvarProjeto projeto={projeto} dados={{ tipo: 'placa', config: { conteudo: conteudo.salvo, placa: config } }} aoSalvar={aoSalvar} />
        </div>
      </div>
    </section>
  )
}

function Bloco({ titulo, aberto, children }: { titulo: string; aberto?: boolean; children: ReactNode }) {
  return (
    <details open={aberto} className="rounded-md border border-slate-200 bg-white">
      <summary className="cursor-pointer px-3 py-2 font-medium">{titulo}</summary>
      <div className="space-y-3 border-t border-slate-200 p-3">{children}</div>
    </details>
  )
}

function Ativo({ valor, mudar, rotulo = 'Mostrar na placa' }: { valor: boolean; mudar: (v: boolean) => void; rotulo?: string }) {
  return (
    <label className="flex items-center gap-2">
      <input type="checkbox" checked={valor} onChange={(e) => mudar(e.target.checked)} />
      <span className="text-sm font-medium">{rotulo}</span>
    </label>
  )
}

function Posicao({ elem, mudar }: { elem: { x: number; y: number }; mudar: (p: { x?: number; y?: number }) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <CampoNumero rotulo="Posição X (mm)" valor={elem.x} mudar={(x) => mudar({ x })} />
      <CampoNumero rotulo="Posição Y (mm)" valor={elem.y} mudar={(y) => mudar({ y })} />
    </div>
  )
}

function EscolhaCor({ cores, valor, mudar }: { cores: string[]; valor: IndiceCor; mudar: (c: IndiceCor) => void }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">Cor</span>
      <select
        className={estiloEntrada}
        value={valor}
        onChange={(e) => mudar(Number(e.target.value) as IndiceCor)}
        style={{ borderLeft: `12px solid ${cores[valor]}` }}
      >
        {cores.map((_, i) => (
          <option key={i} value={i}>
            Cor {i + 1}{i === 0 ? ' (base)' : ''}
          </option>
        ))}
      </select>
    </label>
  )
}

function EditorTexto({
  titulo,
  elem,
  cores,
  mudar,
}: {
  titulo: string
  elem: ElementoTexto
  cores: string[]
  mudar: (p: Partial<ElementoTexto>) => void
}) {
  return (
    <Bloco titulo={titulo}>
      <Ativo valor={elem.ativo} mudar={(ativo) => mudar({ ativo })} />
      <label className="block">
        <span className="text-sm font-medium">Texto</span>
        <input className={estiloEntrada} value={elem.texto} onChange={(e) => mudar({ texto: e.target.value })} />
      </label>
      <Posicao elem={elem} mudar={mudar} />
      <div className="grid grid-cols-2 gap-3">
        <CampoNumero rotulo="Altura da letra (mm)" valor={elem.altura} mudar={(altura) => mudar({ altura })} />
        <EscolhaCor cores={cores} valor={elem.cor} mudar={(cor) => mudar({ cor })} />
      </div>
    </Bloco>
  )
}

function Lista({ itens, estilo, papel }: { itens: string[]; estilo: string; papel: 'alert' | 'status' }) {
  if (!itens.length) return null
  return (
    <ul role={papel} className={`list-disc rounded-md p-3 pl-8 text-sm ${estilo}`}>
      {itens.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  )
}
