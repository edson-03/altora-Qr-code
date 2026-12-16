import type { TipoAviso } from '../componentes/Aviso.tsx'
import type { ConfigProjeto } from '../dados/projetos.ts'
import { avisosDeCor } from '../geometria/cores.ts'
import { calcularNfc } from '../geometria/editor.ts'
import { avisosLayout, type Mesa } from '../geometria/layout.ts'
import { semaforo } from '../geometria/medidas.ts'
import { LETRA_MINIMA } from '../geometria/placa.ts'
import { configDe, coresDe, tamanhoAtual, TAMANHOS } from './modelos.ts'
import { errosDeMedida, nomesDe, type Gerada } from './usePecaGerada.ts'

export type Correcao = 'preencher' | 'aumentar' | 'cores' | 'espessura'
export type Item = {
  nivel: Exclude<TipoAviso, 'instrucao'>
  titulo: string
  detalhe?: string
  correcao?: Correcao
  /** Impede baixar o arquivo. */
  bloqueia?: boolean
}

export type EstadoPeca = {
  dados: ConfigProjeto
  /** O QR está pronto para usar? E, se não, qual é a mensagem. */
  conteudo: { ok: boolean; preenchido: boolean; erro: string | null }
  gerada: Gerada | null
  erroGeracao: string | null
  icone: { erro: string | null; avisos: string[]; falta: boolean }
  mesa: Mesa
}

const fmt = (n: number, casas = 2) => n.toFixed(casas).replace('.', ',')
const num = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',')

/** Separa "O que houve. Como corrigir." em título e detalhe. */
function separar(nivel: Item['nivel'], frase: string, correcao?: Correcao): Item {
  const i = frase.search(/\. [A-ZÀ-Ú]/)
  // Todo erro que já vem escrito pela geometria impede baixar.
  const base = { nivel, correcao, bloqueia: nivel === 'ruim' }
  return i < 0 ? { ...base, titulo: frase } : { ...base, titulo: frase.slice(0, i), detalhe: frase.slice(i + 2) }
}

const SEM_LIMITE = { largura: Infinity, profundidade: Infinity }

export const usaQR = (d: ConfigProjeto) => configDe(d)?.qr.ativo ?? true

/** Conferência antes de imprimir: erros que impedem, avisos e o que já está certo, nessa ordem. */
export function examinar({ dados: d, conteudo, gerada, erroGeracao, icone, mesa }: EstadoPeca): Item[] {
  const itens: Item[] = []
  const c = configDe(d)
  const qr = usaQR(d)

  if (d.tipo === 'chaveiro' && c!.titulo.ativo && !nomesDe(d).length) {
    itens.push({ nivel: 'ruim', bloqueia: true, titulo: 'Falta a lista de nomes', detalhe: 'Digite pelo menos um nome, ou desligue o texto.', correcao: 'preencher' })
  }
  if (qr && !conteudo.ok) {
    itens.push({
      nivel: 'ruim',
      bloqueia: true,
      titulo: conteudo.preenchido ? 'O conteúdo do QR precisa de ajuste' : 'Falta o conteúdo do QR',
      detalhe: (conteudo.preenchido && conteudo.erro) || 'Volte ao passo 1 para preencher.',
      correcao: 'preencher',
    })
  }
  for (const e of errosDeMedida(d)) itens.push(separar('ruim', e, e.startsWith('NFC: a cavidade precisa') ? 'espessura' : undefined))
  if (erroGeracao) itens.push(separar('ruim', erroGeracao))
  if (icone.erro) itens.push(separar('ruim', icone.erro))

  if (qr && conteudo.ok && gerada?.modulo) {
    const cor = semaforo(gerada.modulo)
    const t = tamanhoAtual(d)
    const correcao = d.tipo !== 'chaveiro' && t !== null && t < TAMANHOS[d.tipo].length - 1 ? 'aumentar' : undefined
    const medida = `Módulo de ${fmt(gerada.modulo)} mm`
    if (cor === 'verde') itens.push({ nivel: 'bom', titulo: 'O QR tem bom tamanho para ler', detalhe: medida })
    else if (cor === 'amarelo') itens.push({ nivel: 'atencao', titulo: 'O QR pode falhar na leitura', detalhe: `${medida}. Aumente se puder.`, correcao })
    else itens.push({ nivel: 'ruim', titulo: 'O QR ficou pequeno demais', detalhe: `${medida}. Aumente o QR ou encurte o conteúdo.`, correcao })
  }
  if (qr) {
    const cores = coresDe(d)
    const avisos = avisosDeCor(cores[0], cores[c ? c.qr.cor : 1])
    if (avisos.length) for (const a of avisos) itens.push(separar('atencao', a, 'cores'))
    else itens.push({ nivel: 'bom', titulo: 'As cores têm bom contraste' })
  }

  if (gerada) {
    if (c) {
      const layout = avisosLayout(c.formato, gerada.caixas, d.tipo === 'placa' ? mesa : SEM_LIMITE, c.suporte.ativo)
      for (const a of layout) itens.push(separar('atencao', a))
      if (d.tipo === 'placa' && !layout.some((a) => a.includes('não cabe na mesa'))) {
        itens.push({ nivel: 'bom', titulo: 'Cabe na mesa da impressora', detalhe: `Mesa de ${num(mesa.largura)} × ${num(mesa.profundidade)} mm` })
      }
    } else {
      const { largura, altura } = gerada.medidas
      const cabe = (x: number, y: number) => x <= mesa.largura && y <= mesa.profundidade
      itens.push(
        cabe(largura, altura) || cabe(altura, largura)
          ? { nivel: 'bom', titulo: 'Cabe na mesa da impressora', detalhe: `Mesa de ${num(mesa.largura)} × ${num(mesa.profundidade)} mm` }
          : { nivel: 'atencao', titulo: 'Não cabe na mesa da impressora', detalhe: 'Diminua a peça ou ajuste a mesa em Ajustes.' },
      )
    }
    if (gerada.lote && nomesDe(d).length) {
      const { total, cabem } = gerada.lote
      itens.push(
        cabem < total
          ? { nivel: 'atencao', titulo: `Cabem ${cabem} de ${total} chaveiros na mesa`, detalhe: 'Divida em mais de uma impressão; o 3MF sai com todos.' }
          : { nivel: 'bom', titulo: `${total === 1 ? 'O chaveiro cabe' : `Os ${total} chaveiros cabem`} na mesa`, detalhe: 'Com 5 mm entre as peças' },
      )
    }
    if (gerada.letrasPequenas.length) {
      itens.push({
        nivel: 'atencao',
        titulo: `Letra menor que ${LETRA_MINIMA} mm`,
        detalhe: `Pode sair ilegível em: ${gerada.letrasPequenas.join(', ')}. Encurte o texto ou aumente a peça.`,
      })
    }
    if (gerada.nfc) itens.push({ nivel: 'bom', titulo: 'O chip NFC cabe por dentro', detalhe: `Cavidade de ${fmt(gerada.nfc.diametroCavidade)} mm` })
  }
  if (icone.falta) itens.push({ nivel: 'atencao', titulo: 'Falta o arquivo do ícone', detalhe: 'Escolha um SVG ou desligue o ícone no passo 2.' })
  for (const a of icone.avisos) itens.push(separar('atencao', a))

  const ordem = { ruim: 0, atencao: 1, bom: 2 }
  return itens.sort((a, b) => ordem[a.nivel] - ordem[b.nivel])
}

export const piorNivel = (itens: Item[]): Item['nivel'] => itens[0]?.nivel ?? 'bom'

/** Menor espessura em que a cavidade do NFC cabe. */
export const espessuraParaNfc = (d: ConfigProjeto) => calcularNfc(configDe(d)!.nfc).baseMinima
