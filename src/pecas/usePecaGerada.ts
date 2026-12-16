import { useEffect, useMemo, useState } from 'react'
import type { PartePrevia } from '../componentes/Previa3D.tsx'
import type { ConfigProjeto } from '../dados/projetos.ts'
import { baixarArquivo } from '../exportar/baixar.ts'
import { stlBinario } from '../exportar/stl.ts'
import { arquivo3MF } from '../exportar/tresmf.ts'
import { lerNomes, MAX_NOMES, type LoteChaveiros } from '../geometria/chaveiros.ts'
import { gerarChaveirosNoWorker, gerarPlacaEditorNoWorker, gerarPlacaNoWorker } from '../geometria/cliente.ts'
import { pesoPLA } from '../geometria/cores.ts'
import { validarConfig, type CalculoNfc } from '../geometria/editor.ts'
import type { Caixas, Mesa } from '../geometria/layout.ts'
import { lerNumero, validarParametros, type ParametrosPlaca } from '../geometria/medidas.ts'
import { LETRA_MINIMA, type Placa } from '../geometria/placa.ts'
import type { PlacaEditor } from '../geometria/placaEditor.ts'
import type { IconeLido } from '../geometria/svg.ts'
import type { MatrizQR } from '../qr/matriz.ts'
import { configDe, coresDe } from './modelos.ts'

type Bruta =
  | { tipo: 'plaquinha'; placa: Placa }
  | { tipo: 'placa'; placa: PlacaEditor }
  | { tipo: 'chaveiro'; lote: LoteChaveiros }

/** A peça pronta, no mesmo formato para os três tipos. */
export type Gerada = {
  previa: PartePrevia[]
  medidas: { largura: number; altura: number; espessuraTotal: number }
  pesos: { nome: string; gramas: number }[]
  gramas: number
  modulo: number | null
  caixas: Caixas
  nfc: CalculoNfc | null
  /** Chaveiros no lote e quantos cabem na mesa. */
  lote: { total: number; cabem: number } | null
  letrasPequenas: string[]
  /** Partes de cor diferente no 3MF. */
  cores: number
  baixar3MF: () => void
  baixarSTL: (() => void) | null
}

export const parametrosDe = (d: Extract<ConfigProjeto, { tipo: 'plaquinha' }>): ParametrosPlaca => {
  const c = d.config.plaquinha.campos
  return { largura: lerNumero(c.largura), espessura: lerNumero(c.espessura), relevo: lerNumero(c.relevo), texto: c.texto }
}

/** Nomes que vão virar chaveiros. Vazio quando o texto está desligado. */
export const nomesDe = (d: ConfigProjeto): string[] =>
  d.tipo === 'chaveiro' && d.config.chaveiro.titulo.ativo ? lerNomes(d.config.nomes) : []

/** Problemas nas medidas que impedem gerar a peça. */
export function errosDeMedida(d: ConfigProjeto): string[] {
  if (d.tipo === 'plaquinha') return validarParametros(parametrosDe(d))
  const erros = validarConfig(configDe(d)!)
  if (d.tipo === 'chaveiro') {
    const n = nomesDe(d).length
    if (n > MAX_NOMES) erros.push(`A lista tem ${n} nomes. O limite é ${MAX_NOMES}; divida em mais de uma peça.`)
  }
  return erros
}

const inteiro = (n: number) => n.toFixed(0)

function resumir(b: Bruta, d: ConfigProjeto): Gerada {
  const cores = coresDe(d)
  if (b.tipo === 'plaquinha') {
    const { placa } = b
    const { base, qr } = placa.partes
    const nome = `plaquinha-${inteiro(placa.medidas.largura)}mm`
    return {
      previa: [
        { malha: base.malha, cor: cores[0], contorno: true },
        { malha: qr.malha, cor: cores[1] },
      ],
      medidas: placa.medidas,
      pesos: [
        { nome: 'Base', gramas: pesoPLA(base.volume) },
        { nome: 'QR', gramas: pesoPLA(qr.volume) },
      ],
      gramas: pesoPLA(placa.volume),
      modulo: placa.modulo,
      caixas: {},
      nfc: null,
      lote: null,
      letrasPequenas: placa.alturaLetra !== null && placa.alturaLetra < LETRA_MINIMA ? ['Texto embaixo do QR'] : [],
      cores: 2,
      baixar3MF: () =>
        baixarArquivo(
          arquivo3MF([
            {
              nome: 'Plaquinha',
              partes: [
                { nome: 'Base', cor: cores[0], malha: base.malha },
                { nome: 'QR', cor: cores[1], malha: qr.malha },
              ],
            },
          ]),
          `${nome}.3mf`,
          'model/3mf',
        ),
      baixarSTL: () => baixarArquivo(stlBinario(placa.malha), `${nome}.stl`, 'model/stl'),
    }
  }

  if (b.tipo === 'placa') {
    const { placa } = b
    const { suporte } = placa
    const pesos = placa.partes.map((p) => ({ nome: p.nome, gramas: pesoPLA(p.volume) }))
    if (suporte) pesos.push({ nome: 'Pé de mesa', gramas: pesoPLA(suporte.volume) })
    return {
      previa: [
        ...placa.partes.map((p) => ({ malha: p.malha, cor: cores[p.indiceCor], contorno: p.indiceCor === 0 })),
        ...(suporte ? [{ malha: suporte.malha, cor: cores[0], contorno: true }] : []),
      ],
      medidas: placa.medidas,
      pesos,
      gramas: pesos.reduce((s, p) => s + p.gramas, 0),
      modulo: placa.moduloQR,
      caixas: placa.caixas,
      nfc: placa.nfc,
      lote: null,
      letrasPequenas: Object.entries(placa.alturasTexto)
        .filter(([, h]) => h < LETRA_MINIMA)
        .map(([n]) => (n === 'titulo' ? 'Título' : 'Frase de baixo')),
      cores: placa.partes.length,
      baixar3MF: () =>
        baixarArquivo(
          arquivo3MF([
            { nome: 'Placa', partes: placa.partes.map((p) => ({ nome: p.nome, cor: cores[p.indiceCor], malha: p.malha })) },
            ...(suporte ? [{ nome: 'Base de mesa', partes: [{ nome: 'Base de mesa', cor: cores[0], malha: suporte.malha }] }] : []),
          ]),
          `placa-${inteiro(placa.medidas.largura)}x${inteiro(placa.medidas.altura)}mm.3mf`,
          'model/3mf',
        ),
      baixarSTL: null,
    }
  }

  const { lote } = b
  const { modelo, chaveiros } = lote
  const porCor = new Map<string, number>()
  for (const c of chaveiros) for (const p of c.partes) porCor.set(p.nome, (porCor.get(p.nome) ?? 0) + pesoPLA(p.volume))
  const nomeDe = (nome: string, i: number) => nome || `Chaveiro ${i + 1}`
  return {
    previa: chaveiros.flatMap((c) => c.partes.map((p) => ({ malha: p.malha, cor: cores[p.indiceCor], contorno: p.indiceCor === 0 }))),
    medidas: modelo.medidas,
    pesos: [...porCor].map(([nome, gramas]) => ({ nome, gramas })),
    gramas: pesoPLA(chaveiros.reduce((s, c) => s + c.volume, 0)),
    modulo: modelo.moduloQR,
    caixas: modelo.caixas,
    nfc: null,
    lote: { total: chaveiros.length, cabem: lote.cabem },
    letrasPequenas: chaveiros.filter((c) => c.alturaLetra !== null && c.alturaLetra < LETRA_MINIMA).map((c) => c.nome),
    cores: modelo.partes.length,
    baixar3MF: () =>
      baixarArquivo(
        arquivo3MF(
          chaveiros.map((c, i) => ({
            nome: nomeDe(c.nome, i),
            partes: c.partes.map((p) => ({ nome: `${nomeDe(c.nome, i)} - ${p.nome}`, cor: cores[p.indiceCor], malha: p.malha })),
          })),
        ),
        `chaveiros-${chaveiros.length}un.3mf`,
        'model/3mf',
      ),
    baixarSTL: null,
  }
}

async function gerar(d: ConfigProjeto, matriz: MatrizQR, icone: IconeLido | null, mesa: Mesa): Promise<Bruta | { erro: string }> {
  if (d.tipo === 'plaquinha') {
    const r = await gerarPlacaNoWorker({ matriz, parametros: parametrosDe(d) })
    return r.ok ? { tipo: d.tipo, placa: r.placa } : { erro: r.erro }
  }
  const config = configDe(d)!
  const qr = config.qr.ativo ? matriz : null
  const desenho = config.icone.ativo ? icone : null
  if (d.tipo === 'placa') {
    const r = await gerarPlacaEditorNoWorker({ config, matriz: qr, icone: desenho })
    return r.ok ? { tipo: d.tipo, placa: r.placa } : { erro: r.erro }
  }
  // Sem nomes ainda: um chaveiro de exemplo, só para a prévia.
  const nomes = config.titulo.ativo ? (nomesDe(d).length ? nomesDe(d) : ['Nome']) : []
  const r = await gerarChaveirosNoWorker({ config, nomes, matriz: qr, icone: desenho, mesa })
  return r.ok ? { tipo: d.tipo, lote: r.lote } : { erro: r.erro }
}

/** Gera a peça no worker cerca de meio segundo depois da última alteração. */
export function usePecaGerada(d: ConfigProjeto, matriz: MatrizQR, icone: IconeLido | null, mesa: Mesa) {
  const [bruta, setBruta] = useState<Bruta | null>(null)
  const [gerando, setGerando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    if (errosDeMedida(d).length) {
      setBruta(null)
      setGerando(false)
      setErro(null)
      return
    }
    setGerando(true)
    let cancelado = false
    const espera = setTimeout(async () => {
      const r = await gerar(d, matriz, icone, mesa)
      if (cancelado) return
      setGerando(false)
      if ('erro' in r) {
        setBruta(null)
        setErro(r.erro)
      } else {
        setBruta(r)
        setErro(null)
      }
    }, 500)
    return () => {
      cancelado = true
      clearTimeout(espera)
    }
  }, [d, matriz, icone, mesa])

  const gerada = useMemo(() => (bruta && bruta.tipo === d.tipo ? resumir(bruta, d) : null), [bruta, d])
  return { gerada, gerando, erro }
}
