import { CampoCor } from '../../componentes/CampoCor.tsx'
import { CampoMedida, CampoNumero } from '../../componentes/CampoNumero.tsx'
import { estiloArquivo } from '../../componentes/estilos.ts'
import { Ativo, Bloco, CampoTexto, EscolhaCor, Opcoes, Posicao } from '../../componentes/Formulario.tsx'
import type { ConfigProjeto, EstadoPlaquinha } from '../../dados/projetos.ts'
import { calcularNfc, SUPORTE, type ConfigPlaca, type TipoFormato } from '../../geometria/editor.ts'
import { lerIconeSVG } from '../../geometria/svg.ts'
import { contornoDe } from '../../pecas/contorno.ts'
import {
  aplicarCombinacao,
  aplicarCor,
  aplicarFormato,
  aplicarTamanho,
  comConfig,
  COMBINACOES,
  configDe,
  coresDe,
  tamanhoAtual,
  TAMANHOS,
} from '../../pecas/modelos.ts'
import { Titulo } from './PassoConteudo.tsx'

const mm = (n: number) => (Number.isFinite(n) ? `${String(Math.round(n * 100) / 100).replace('.', ',')} mm` : '?')
const FORMATOS: Record<TipoFormato, string> = { retangulo: 'Retângulo', quadrado: 'Quadrado', circulo: 'Círculo', gota: 'Gota' }

type Props = { dados: ConfigProjeto; mudar: (d: ConfigProjeto) => void }

/** Liga o NFC e, se a base for fina para o chip, sobe a espessura até caber. */
export function ligarNfc(c: ConfigPlaca, ativo: boolean): ConfigPlaca {
  const espessura = ativo ? Math.max(c.espessura, calcularNfc(c.nfc).baseMinima) : c.espessura
  return { ...c, espessura, nfc: { ...c.nfc, ativo } }
}

/** Guarda o SVG e, numa placa com o QR no centro, põe o ícone no espaço entre o QR e a frase. */
export function comIcone(d: ConfigProjeto, svg: string): ConfigProjeto {
  const c = configDe(d)!
  const icone = { ...c.icone, svg, ativo: true }
  const lido = lerIconeSVG(svg)
  if (d.tipo === 'placa' && c.qr.ativo && icone.x === 0 && icone.y === 0 && !('erro' in lido)) {
    const topo = c.qr.y - c.qr.tamanho / 2
    const fundo = c.subtitulo.ativo ? c.subtitulo.y + c.subtitulo.altura / 2 : -contornoDe(d).altura / 2
    const livre = (topo - fundo) * 0.8
    if (livre > 2) {
      icone.y = Math.round(((topo + fundo) / 2) * 10) / 10
      icone.largura = Math.round(Math.max(3, Math.min((livre * lido.largura) / lido.altura, c.qr.tamanho)) * 10) / 10
    }
  }
  return comConfig(d, { ...c, icone })
}

/** Passo 2: escolhas prontas em cima e todos os ajustes finos embaixo. */
export function PassoAparencia({ dados, mudar }: Props) {
  const cores = coresDe(dados)
  const tamanho = tamanhoAtual(dados)
  const combinacao = COMBINACOES.findIndex((c) => c.base === cores[0] && c.relevo === cores[1])
  return (
    <>
      <Titulo>Como ela vai ficar?</Titulo>
      <Textos dados={dados} mudar={mudar} />
      <Opcoes
        rotulo="Tamanho"
        nota={tamanho === null ? 'sob medida' : undefined}
        opcoes={TAMANHOS[dados.tipo].map((t, i) => ({ valor: i, nome: t.nome, detalhe: t.uso }))}
        valor={tamanho}
        mudar={(i) => mudar(aplicarTamanho(dados, i))}
      />
      <Opcoes
        rotulo="Cores"
        nota={combinacao < 0 ? 'sua combinação' : undefined}
        colunas={2}
        opcoes={COMBINACOES.map((c, i) => ({
          valor: i,
          nome: c.nome,
          amostra: (
            <span className="grid size-8.5 shrink-0 place-items-center rounded-controle border border-contorno" style={{ background: c.base }}>
              <span className="size-4 rounded-xs" style={{ background: c.relevo }} />
            </span>
          ),
        }))}
        valor={combinacao < 0 ? null : combinacao}
        mudar={(i) => mudar(aplicarCombinacao(dados, i))}
      />
      {dados.tipo !== 'plaquinha' && <Extras dados={dados} mudar={mudar} />}
      <section className="-mx-4 border-t-8 border-fundo px-4 pt-5 md:-mx-6 md:px-6">
        <h3 className="text-lg font-bold">Todos os ajustes</h3>
        <p className="mt-0.5 mb-3 text-sm text-tinta-suave">Os valores já estão certos para a maioria das peças. Abra só o que quiser mudar.</p>
        {dados.tipo === 'plaquinha' ? <AjustesPlaquinha dados={dados} mudar={mudar} /> : <Ajustes dados={dados} mudar={mudar} />}
      </section>
    </>
  )
}

function Textos({ dados, mudar }: Props) {
  if (dados.tipo === 'plaquinha') {
    const p = dados.config.plaquinha
    return (
      <CampoTexto
        rotulo="Texto embaixo do QR (opcional)"
        valor={p.campos.texto}
        mudar={(texto) => mudar({ tipo: 'plaquinha', config: { ...dados.config, plaquinha: { ...p, campos: { ...p.campos, texto } } } })}
      />
    )
  }
  if (dados.tipo === 'chaveiro') return null
  const c = dados.config.placa
  // Escrever em um texto desligado liga ele de novo.
  const campo = (nome: 'titulo' | 'subtitulo', rotulo: string) => (
    <CampoTexto
      rotulo={rotulo}
      valor={c[nome].ativo ? c[nome].texto : ''}
      mudar={(texto) => mudar(comConfig(dados, { ...c, [nome]: { ...c[nome], texto, ativo: true } }))}
    />
  )
  return (
    <div className="space-y-4">
      {campo('titulo', 'Título')}
      {campo('subtitulo', 'Frase de baixo')}
    </div>
  )
}

function Extras({ dados, mudar }: Props) {
  const c = configDe(dados)!
  const trocar = (patch: Partial<ConfigPlaca>) => mudar(comConfig(dados, { ...c, ...patch }))
  return (
    <div role="group" aria-label="Extras">
      <p className="text-[0.9375rem] font-semibold">Extras</p>
      {dados.tipo === 'placa' && (
        <>
          <Ativo rotulo="Pé de mesa" detalhe="Peça separada que deixa a placa em pé" valor={c.suporte.ativo} mudar={(ativo) => trocar({ suporte: { ativo } })} />
          {c.suporte.ativo && (
            <p className="mb-2 ml-8.5 text-sm text-tinta-suave">
              Bloco com rasgo inclinado {SUPORTE.inclinacao}°, com {mm(SUPORTE.folga)} de folga e {SUPORTE.rasgo} mm de fundo. Sai no mesmo 3MF, ao lado
              da placa, na cor 1.
            </p>
          )}
          <Ativo rotulo="Furo para pendurar" valor={c.furo.ativo} mudar={(ativo) => trocar({ furo: { ...c.furo, ativo } })} />
          <Ativo
            rotulo="Chip NFC por dentro"
            detalhe={`Abre ao encostar o celular. A base fica com pelo menos ${mm(calcularNfc(c.nfc).baseMinima)}.`}
            valor={c.nfc.ativo}
            mudar={(ativo) => mudar(comConfig(dados, ligarNfc(c, ativo)))}
          />
        </>
      )}
      <Ativo rotulo="Ícone ou logotipo" detalhe="Arquivo SVG" valor={c.icone.ativo} mudar={(ativo) => trocar({ icone: { ...c.icone, ativo } })} />
      {c.icone.ativo && (
        <label className="block">
          <span className="text-[0.9375rem] font-semibold">{c.icone.svg ? 'Trocar o arquivo SVG' : 'Arquivo SVG'}</span>
          <input
            type="file"
            accept=".svg,image/svg+xml"
            className={estiloArquivo}
            onChange={async (e) => {
              const arquivo = e.target.files?.[0]
              if (arquivo) mudar(comIcone(dados, await arquivo.text()))
            }}
          />
        </label>
      )}
    </div>
  )
}

function Cores({ dados, mudar }: Props) {
  return (
    <Bloco titulo="Cores da peça">
      <div className="grid grid-cols-1 gap-2 min-[26rem]:grid-cols-2">
        {coresDe(dados).map((cor, i) => (
          <CampoCor
            key={i}
            rotulo={dados.tipo === 'plaquinha' ? ['Cor da base', 'Cor do QR'][i] : `Cor ${i + 1}${i === 0 ? ' (base)' : ''}`}
            valor={cor}
            mudar={(nova) => mudar(aplicarCor(dados, i, nova))}
          />
        ))}
      </div>
    </Bloco>
  )
}

function AjustesPlaquinha({ dados, mudar }: Props) {
  if (dados.tipo !== 'plaquinha') return null
  const { campos } = dados.config.plaquinha
  const trocar = (patch: Partial<EstadoPlaquinha['campos']>) =>
    mudar({ tipo: 'plaquinha', config: { ...dados.config, plaquinha: { ...dados.config.plaquinha, campos: { ...campos, ...patch } } } })
  return (
    <>
      <Bloco titulo="Medidas" resumo={`${campos.largura || '?'} mm`}>
        <div className="grid grid-cols-2 items-end gap-3">
          <CampoMedida rotulo="Largura (mm)" texto={campos.largura} mudar={(largura) => trocar({ largura })} />
          <CampoMedida rotulo="Espessura da base (mm)" texto={campos.espessura} mudar={(espessura) => trocar({ espessura })} />
          <CampoMedida rotulo="Relevo (mm)" texto={campos.relevo} mudar={(relevo) => trocar({ relevo })} />
        </div>
      </Bloco>
      <Cores dados={dados} mudar={mudar} />
    </>
  )
}

function Ajustes({ dados, mudar }: Props) {
  const c = configDe(dados)!
  const f = c.formato
  const chaveiro = dados.tipo === 'chaveiro'
  const mostrar = chaveiro ? 'Mostrar no chaveiro' : 'Mostrar na placa'
  const trocar = (patch: Partial<ConfigPlaca>) => mudar(comConfig(dados, { ...c, ...patch }))
  const elem = <K extends 'titulo' | 'subtitulo' | 'qr' | 'icone' | 'furo' | 'nfc' | 'argola'>(nome: K, patch: Partial<ConfigPlaca[K]>) =>
    trocar({ [nome]: { ...c[nome], ...patch } } as Partial<ConfigPlaca>)
  const formato = (patch: Partial<ConfigPlaca['formato']>) => trocar({ formato: { ...f, ...patch } })
  const { largura, altura } = contornoDe(dados)
  const formatos: TipoFormato[] = chaveiro ? ['retangulo', 'circulo', 'gota'] : ['retangulo', 'quadrado', 'circulo']
  const desligado = 'desligado'

  const texto = (nome: 'titulo' | 'subtitulo', titulo: string) => (
    <Bloco titulo={titulo} resumo={!c[nome].ativo ? desligado : chaveiro ? `letra de ${mm(c[nome].altura)}` : c[nome].texto}>
      <Ativo rotulo={mostrar} valor={c[nome].ativo} mudar={(ativo) => elem(nome, { ativo })} />
      <Posicao elem={c[nome]} mudar={(p) => elem(nome, p)} />
      <CampoNumero rotulo="Altura da letra (mm)" valor={c[nome].altura} mudar={(v) => elem(nome, { altura: v })} />
      <EscolhaCor cores={c.cores} valor={c[nome].cor} mudar={(cor) => elem(nome, { cor })} />
    </Bloco>
  )

  return (
    <>
      <Bloco
        titulo={chaveiro ? 'Formato e argola' : 'Formato e medidas'}
        resumo={`${FORMATOS[f.tipo]}, ${f.tipo === 'circulo' ? `Ø ${mm(largura)}` : `${mm(largura).replace(' mm', '')} × ${mm(altura)}`}`}
      >
        <Opcoes rotulo="Formato" opcoes={formatos.map((t) => ({ valor: t, nome: FORMATOS[t] }))} valor={f.tipo} mudar={(t) => mudar(aplicarFormato(dados, t))} />
        <div key={f.tipo} className="grid grid-cols-2 items-end gap-3">
          <CampoNumero
            rotulo={f.tipo === 'circulo' ? 'Diâmetro (mm)' : f.tipo === 'quadrado' ? 'Lado (mm)' : 'Largura (mm)'}
            valor={f.largura}
            mudar={(v) => formato({ largura: v })}
          />
          {(f.tipo === 'retangulo' || f.tipo === 'gota') && <CampoNumero rotulo="Altura (mm)" valor={f.altura} mudar={(v) => formato({ altura: v })} />}
          {(f.tipo === 'retangulo' || f.tipo === 'quadrado') && <CampoNumero rotulo="Raio do canto (mm)" valor={f.raio} mudar={(v) => formato({ raio: v })} />}
          <CampoNumero rotulo="Espessura da base (mm)" valor={c.espessura} mudar={(v) => trocar({ espessura: v })} />
          <CampoNumero rotulo="Relevo (mm)" valor={c.relevo} mudar={(v) => trocar({ relevo: v })} />
          {chaveiro && <CampoNumero rotulo="Furo da argola, de 4 a 6 (mm)" valor={c.argola.diametro} mudar={(v) => elem('argola', { diametro: v })} />}
        </div>
        {chaveiro &&
          (f.tipo === 'gota' ? (
            <p className="text-sm text-tinta-suave">Na gota, o furo da argola fica na ponta.</p>
          ) : (
            <Opcoes
              rotulo="Lado da argola"
              colunas={2}
              opcoes={[
                { valor: 'esquerda' as const, nome: 'Esquerda' },
                { valor: 'topo' as const, nome: 'Em cima' },
              ]}
              valor={c.argola.lado}
              mudar={(lado) => elem('argola', { lado })}
            />
          ))}
      </Bloco>
      <Cores dados={dados} mudar={mudar} />
      {texto('titulo', chaveiro ? 'Nome' : 'Título')}
      {!chaveiro && texto('subtitulo', 'Frase de baixo')}
      <Bloco titulo="QR" resumo={c.qr.ativo ? mm(c.qr.tamanho) : desligado}>
        <Ativo rotulo={mostrar} valor={c.qr.ativo} mudar={(ativo) => elem('qr', { ativo })} />
        <Posicao elem={c.qr} mudar={(p) => elem('qr', p)} />
        <CampoNumero rotulo="Tamanho com a margem (mm)" valor={c.qr.tamanho} mudar={(tamanho) => elem('qr', { tamanho })} />
        <EscolhaCor cores={c.cores} valor={c.qr.cor} mudar={(cor) => elem('qr', { cor })} />
      </Bloco>
      <Bloco titulo="Ícone" resumo={c.icone.ativo ? mm(c.icone.largura) : desligado}>
        <Ativo rotulo={mostrar} valor={c.icone.ativo} mudar={(ativo) => elem('icone', { ativo })} />
        <Posicao elem={c.icone} mudar={(p) => elem('icone', p)} />
        <CampoNumero rotulo="Largura (mm)" valor={c.icone.largura} mudar={(v) => elem('icone', { largura: v })} />
        <EscolhaCor cores={c.cores} valor={c.icone.cor} mudar={(cor) => elem('icone', { cor })} />
      </Bloco>
      {!chaveiro && (
        <>
          <Bloco titulo="Furo" resumo={c.furo.ativo ? mm(c.furo.diametro) : desligado}>
            <Ativo rotulo="Fazer furo para pendurar" valor={c.furo.ativo} mudar={(ativo) => elem('furo', { ativo })} />
            <Posicao elem={c.furo} mudar={(p) => elem('furo', p)} />
            <CampoNumero rotulo="Diâmetro (mm)" valor={c.furo.diametro} mudar={(diametro) => elem('furo', { diametro })} />
          </Bloco>
          <Bloco titulo="NFC" resumo={c.nfc.ativo ? `chip de ${mm(c.nfc.diametro)}` : desligado}>
            <Ativo rotulo="Cavidade interna para chip NFC" valor={c.nfc.ativo} mudar={(ativo) => mudar(comConfig(dados, ligarNfc(c, ativo)))} />
            <div className="grid grid-cols-2 items-end gap-3">
              <CampoNumero rotulo="Diâmetro do chip (mm)" valor={c.nfc.diametro} mudar={(diametro) => elem('nfc', { diametro })} />
              <CampoNumero rotulo="Folga no diâmetro (mm)" valor={c.nfc.folga} mudar={(folga) => elem('nfc', { folga })} />
              <CampoNumero rotulo="Espessura do chip (mm)" valor={c.nfc.espessura} mudar={(espessura) => elem('nfc', { espessura })} />
              <CampoNumero rotulo="Altura da camada (mm)" valor={c.nfc.camada} mudar={(camada) => elem('nfc', { camada })} />
            </div>
            <Posicao elem={c.nfc} mudar={(p) => elem('nfc', p)} />
          </Bloco>
        </>
      )}
    </>
  )
}
