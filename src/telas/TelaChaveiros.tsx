import { useEffect, useMemo, useState } from 'react'
import { CampoNumero } from '../componentes/CampoNumero.tsx'
import { CamposQR } from '../componentes/CamposQR.tsx'
import { Ativo, baixarArquivo, Bloco, EscolhaCor, Lista, Posicao } from '../componentes/Formulario.tsx'
import { Previa3D } from '../componentes/Previa3D.tsx'
import { SalvarProjeto } from '../componentes/SalvarProjeto.tsx'
import { useConteudoQR } from '../componentes/useConteudoQR.ts'
import { lerMesa } from '../dados/configuracoes.ts'
import { completarConfigPlaca, type Projeto } from '../dados/projetos.ts'
import { arquivo3MF } from '../exportar/tresmf.ts'
import { CHAVEIRO_PADRAO, lerNomes, MAX_NOMES, type LoteChaveiros } from '../geometria/chaveiros.ts'
import { gerarChaveirosNoWorker } from '../geometria/cliente.ts'
import { avisosDeCor, pesoPLA } from '../geometria/cores.ts'
import { validarConfig, type ConfigPlaca, type TipoFormato } from '../geometria/editor.ts'
import { avisosLayout } from '../geometria/layout.ts'
import { semaforo } from '../geometria/medidas.ts'
import { LETRA_MINIMA } from '../geometria/placa.ts'
import { lerIconeSVG } from '../geometria/svg.ts'

const estiloEntrada = 'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2'
const fmt = (n: number, casas = 2) => n.toFixed(casas).replace('.', ',')
const textoSemaforo = {
  verde: 'bom para imprimir',
  amarelo: 'pode falhar na leitura; aumente o QR se puder',
  vermelho: 'pequeno demais; aumente o QR ou encurte o conteúdo',
}
const SEM_LIMITE = { largura: Infinity, profundidade: Infinity }

type ProjetoChaveiro = Extract<Projeto, { tipo: 'chaveiro' }>

export function TelaChaveiros({ projeto, aoSalvar }: { projeto: ProjetoChaveiro | null; aoSalvar: (p: Projeto) => void }) {
  const conteudo = useConteudoQR(projeto?.config.conteudo)
  const [config, setConfig] = useState<ConfigPlaca>(() =>
    projeto ? completarConfigPlaca(projeto.config.chaveiro, CHAVEIRO_PADRAO) : CHAVEIRO_PADRAO,
  )
  const [textoNomes, setTextoNomes] = useState(projeto?.config.nomes ?? CHAVEIRO_PADRAO.titulo.texto)
  const [mesa] = useState(lerMesa)
  const [lote, setLote] = useState<LoteChaveiros | null>(null)
  const [gerando, setGerando] = useState(false)
  const [erroGeracao, setErroGeracao] = useState<string | null>(null)

  const nomes = useMemo(() => lerNomes(textoNomes), [textoNomes])
  const matriz = config.qr.ativo ? conteudo.matriz : null
  const icone = useMemo(() => (config.icone.svg ? lerIconeSVG(config.icone.svg) : null), [config.icone.svg])
  const iconeOk = icone && !('erro' in icone) ? icone : null

  const erros = validarConfig(config)
  if (config.titulo.ativo && !nomes.length) erros.push('Digite pelo menos um nome, ou desligue o texto.')
  if (nomes.length > MAX_NOMES) erros.push(`A lista tem ${nomes.length} nomes. O limite é ${MAX_NOMES}; divida em mais de um projeto.`)

  const mudar = (patch: Partial<ConfigPlaca>) => setConfig((c) => ({ ...c, ...patch }))
  const mudarElem = <K extends 'titulo' | 'qr' | 'icone' | 'argola'>(nome: K, patch: Partial<ConfigPlaca[K]>) =>
    setConfig((c) => ({ ...c, [nome]: { ...c[nome], ...patch } }))

  // Gera os chaveiros no worker cerca de meio segundo depois da última alteração.
  const podeGerar = erros.length === 0
  useEffect(() => {
    if (!podeGerar) {
      setLote(null)
      setGerando(false)
      return
    }
    setGerando(true)
    let cancelado = false
    const espera = setTimeout(async () => {
      const r = await gerarChaveirosNoWorker({
        config,
        nomes: config.titulo.ativo ? nomes : [],
        matriz,
        icone: config.icone.ativo ? iconeOk : null,
        mesa,
      })
      if (cancelado) return
      setGerando(false)
      if (r.ok) {
        setLote(r.lote)
        setErroGeracao(null)
      } else {
        setLote(null)
        setErroGeracao(r.erro)
      }
    }, 500)
    return () => {
      cancelado = true
      clearTimeout(espera)
    }
  }, [podeGerar, config, nomes, matriz, iconeOk, mesa])

  const partesPrevia = useMemo(
    () => lote?.chaveiros.flatMap((c) => c.partes.map((p) => ({ malha: p.malha, cor: config.cores[p.indiceCor] }))) ?? [],
    [lote, config.cores],
  )

  const avisos: string[] = []
  if (lote) {
    avisos.push(...avisosLayout(config.formato, lote.modelo.caixas, SEM_LIMITE))
    const total = lote.chaveiros.length
    if (lote.cabem < total) {
      avisos.push(
        `Cabem ${lote.cabem} de ${total} chaveiros na mesa de ${mesa.largura} × ${mesa.profundidade} mm. Divida em mais de uma impressão; o 3MF sai com todos.`,
      )
    }
    const pequenos = lote.chaveiros.filter((c) => c.alturaLetra !== null && c.alturaLetra < LETRA_MINIMA).map((c) => c.nome)
    if (pequenos.length) {
      avisos.push(`Letra menor que ${LETRA_MINIMA} mm em: ${pequenos.join(', ')}. Encurte o nome ou aumente o chaveiro.`)
    }
  }
  if (config.qr.ativo) avisos.push(...avisosDeCor(config.cores[0], config.cores[config.qr.cor]))
  if (iconeOk) avisos.push(...iconeOk.avisos)
  if (config.qr.ativo && !conteudo.matriz) avisos.push('Preencha o conteúdo do QR para ele aparecer no chaveiro.')

  const moduloQR = lote?.modelo.moduloQR ?? null
  const pronto = lote && !gerando
  const f = config.formato

  const enviarIcone = async (arquivo: File | undefined) => {
    if (!arquivo) return
    mudarElem('icone', { svg: await arquivo.text(), ativo: true })
  }

  return (
    <section>
      <h2 className="text-xl font-semibold">Chaveiros</h2>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <Bloco titulo="Nomes" aberto>
            <Ativo valor={config.titulo.ativo} mudar={(ativo) => mudarElem('titulo', { ativo })} rotulo="Texto no chaveiro" />
            <label className="block">
              <span className="text-sm font-medium">Um nome por linha (até {MAX_NOMES}). Cada nome vira um chaveiro.</span>
              <textarea className={estiloEntrada} rows={5} value={textoNomes} onChange={(e) => setTextoNomes(e.target.value)} />
            </label>
            <p className="text-sm text-slate-600">
              {nomes.length} nome(s). Nomes compridos ficam com a letra menor para caber.
            </p>
            <Posicao elem={config.titulo} mudar={(p) => mudarElem('titulo', p)} />
            <div className="grid grid-cols-2 gap-3">
              <CampoNumero rotulo="Altura da letra (mm)" valor={config.titulo.altura} mudar={(altura) => mudarElem('titulo', { altura })} />
              <EscolhaCor cores={config.cores} valor={config.titulo.cor} mudar={(cor) => mudarElem('titulo', { cor })} />
            </div>
          </Bloco>

          <Bloco titulo="Formato e argola" aberto>
            <label className="block">
              <span className="text-sm font-medium">Formato</span>
              <select
                className={estiloEntrada}
                value={f.tipo}
                onChange={(e) => {
                  const tipo = e.target.value as TipoFormato
                  // A gota precisa ser mais alta que larga; começa com medidas que funcionam.
                  const medidas = tipo === 'gota' ? { largura: 30, altura: 45 } : tipo === 'circulo' ? { largura: 35, altura: f.altura } : {}
                  mudar({ formato: { ...f, tipo, ...medidas } })
                }}
              >
                <option value="retangulo">Retângulo com cantos arredondados</option>
                <option value="circulo">Círculo</option>
                <option value="gota">Gota</option>
              </select>
            </label>
            <div key={f.tipo} className="grid grid-cols-2 gap-3">
              <CampoNumero
                rotulo={f.tipo === 'circulo' ? 'Diâmetro (mm)' : 'Largura (mm)'}
                valor={f.largura}
                mudar={(largura) => mudar({ formato: { ...f, largura } })}
              />
              {f.tipo !== 'circulo' && (
                <CampoNumero rotulo="Altura (mm)" valor={f.altura} mudar={(altura) => mudar({ formato: { ...f, altura } })} />
              )}
              {f.tipo === 'retangulo' && (
                <CampoNumero rotulo="Raio do canto (mm)" valor={f.raio} mudar={(raio) => mudar({ formato: { ...f, raio } })} />
              )}
              <CampoNumero rotulo="Espessura (mm)" valor={config.espessura} mudar={(espessura) => mudar({ espessura })} />
              <CampoNumero rotulo="Relevo (mm)" valor={config.relevo} mudar={(relevo) => mudar({ relevo })} />
              <CampoNumero
                rotulo="Furo da argola (4 a 6 mm)"
                valor={config.argola.diametro}
                mudar={(diametro) => mudarElem('argola', { diametro })}
              />
            </div>
            {f.tipo === 'gota' ? (
              <p className="text-sm text-slate-600">Na gota, o furo da argola fica na ponta.</p>
            ) : (
              <label className="block">
                <span className="text-sm font-medium">Lado da argola</span>
                <select
                  className={estiloEntrada}
                  value={config.argola.lado}
                  onChange={(e) => mudarElem('argola', { lado: e.target.value as 'topo' | 'esquerda' })}
                >
                  <option value="esquerda">Esquerda</option>
                  <option value="topo">Em cima</option>
                </select>
              </label>
            )}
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

          <Bloco titulo="QR (opcional)">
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

          <Bloco titulo="Ícone (opcional)">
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
        </div>

        <div className="space-y-4">
          {lote ? (
            <Previa3D partes={partesPrevia} />
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center rounded-md bg-slate-100 text-sm text-slate-500">
              {gerando ? 'Gerando os chaveiros…' : 'Corrija as medidas para ver a prévia.'}
            </div>
          )}

          <Lista itens={erros} estilo="bg-red-50 text-red-800" papel="alert" />
          {erroGeracao && (
            <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
              {erroGeracao}
            </p>
          )}
          <Lista itens={avisos} estilo="bg-yellow-50 text-yellow-900" papel="status" />

          {lote && (
            <div className="space-y-1 text-sm">
              <p>
                {lote.chaveiros.length} chaveiro(s) de {fmt(lote.modelo.medidas.largura)} × {fmt(lote.modelo.medidas.altura)} ×{' '}
                {fmt(lote.modelo.medidas.espessuraTotal)} mm{gerando && ' (atualizando…)'}
              </p>
              <p>
                Peso estimado em PLA: <strong>{fmt(pesoPLA(lote.chaveiros.reduce((s, c) => s + c.volume, 0)), 1)} g</strong> no total (
                {fmt(pesoPLA(lote.modelo.volume), 1)} g cada, aproximadamente)
              </p>
              {moduloQR && (
                <p>
                  Módulo do QR: <strong>{fmt(moduloQR)} mm</strong> — {textoSemaforo[semaforo(moduloQR)]}.
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={!pronto}
            onClick={() =>
              lote &&
              baixarArquivo(
                arquivo3MF(
                  lote.chaveiros.map((c, i) => ({
                    nome: c.nome || `Chaveiro ${i + 1}`,
                    partes: c.partes.map((p) => ({ nome: `${c.nome || `Chaveiro ${i + 1}`} - ${p.nome}`, cor: config.cores[p.indiceCor], malha: p.malha })),
                  })),
                ),
                `chaveiros-${lote.chaveiros.length}un.3mf`,
                'model/3mf',
              )
            }
            className="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-40"
          >
            Baixar 3MF ({lote?.chaveiros.length ?? 0} chaveiro{lote?.chaveiros.length === 1 ? '' : 's'})
          </button>
          <SalvarProjeto
            projeto={projeto}
            dados={{ tipo: 'chaveiro', config: { conteudo: conteudo.salvo, chaveiro: config, nomes: textoNomes } }}
            aoSalvar={aoSalvar}
          />
        </div>
      </div>
    </section>
  )
}
