import { useState } from 'react'
import { Aviso } from '../../componentes/Aviso.tsx'
import { CamposQR } from '../../componentes/CamposQR.tsx'
import { botao } from '../../componentes/estilos.ts'
import { Ativo, Bloco, CampoTexto, Opcoes } from '../../componentes/Formulario.tsx'
import { QrSvg } from '../../componentes/QrSvg.tsx'
import type { ConteudoQR } from '../../componentes/useConteudoQR.ts'
import type { ConfigProjeto, ConteudoSalvo } from '../../dados/projetos.ts'
import { baixarImagemQR, type FormatoImagem } from '../../exportar/imagemQR.ts'
import { MAX_NOMES } from '../../geometria/chaveiros.ts'
import { comConfig, conteudoVazio, MODELOS } from '../../pecas/modelos.ts'
import { nomesDe } from '../../pecas/usePecaGerada.ts'
import { tiposQR } from '../../qr/catalogo.ts'

const PERGUNTA: Record<string, string> = {
  link: 'Para onde o QR leva?',
  whatsapp: 'Qual é o número?',
  instagram: 'Qual é o perfil?',
  google: 'Qual é o link de avaliação?',
  pix: 'Quem vai receber?',
  wifi: 'Qual é a rede?',
}

const FORMATOS: FormatoImagem[] = ['png', 'jpg', 'svg']

const comConteudo = (d: ConfigProjeto, conteudo: ConteudoSalvo) => ({ ...d, config: { ...d.config, conteudo } }) as ConfigProjeto

/** Troca o tipo de QR. O título e a frase acompanham, menos quando foram escritos pelo usuário. */
export function trocarTipo(d: ConfigProjeto, tipoId: string): ConfigProjeto {
  const novo = comConteudo(d, conteudoVazio(tipoId))
  const m = MODELOS.find((x) => x.tipoId === tipoId)
  if (novo.tipo !== 'placa' || !m) return novo
  const c = novo.config.placa
  const pronto = MODELOS.some((x) => x.titulo === c.titulo.texto && x.subtitulo === c.subtitulo.texto)
  if (!pronto) return novo
  return comConfig(novo, { ...c, titulo: { ...c.titulo, texto: m.titulo }, subtitulo: { ...c.subtitulo, texto: m.subtitulo } })
}

/** Passo 1: o que o QR guarda e, nos chaveiros, os nomes. */
export function PassoConteudo({ dados, mudar, conteudo }: { dados: ConfigProjeto; mudar: (d: ConfigProjeto) => void; conteudo: ConteudoQR }) {
  const { tipo, resultado, texto, preenchido, matriz } = conteudo
  const [erroImagem, setErroImagem] = useState<string | null>(null)
  const tipos = (
    <Opcoes
      rotulo="Tipo de QR"
      opcoes={tiposQR.map((t) => ({ valor: t.id, nome: t.nome.replace(' (avaliação)', '') }))}
      valor={tipo.id}
      mudar={(id) => id !== tipo.id && mudar(trocarTipo(dados, id))}
    />
  )
  const campos = <CamposQR conteudo={dados.config.conteudo} mudar={(c) => mudar(comConteudo(dados, c))} />
  const retorno = (
    <>
      {preenchido && !resultado.ok && <Aviso tipo="atencao">{resultado.erro}</Aviso>}
      {matriz && texto && (
        <div className="flex items-center gap-4 rounded-bloco bg-fundo p-3.5">
          <div className="w-28 shrink-0 overflow-hidden rounded-controle">
            <QrSvg matriz={matriz} />
          </div>
          <div className="min-w-0">
            <p className="font-bold">Teste agora</p>
            <p className="text-sm text-tinta-suave">Aponte o seu celular. O QR guarda:</p>
            <code className="line-clamp-4 font-mono text-sm break-all">{texto}</code>
          </div>
        </div>
      )}
      {matriz && texto && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Baixar imagem do QR">
          {FORMATOS.map((f) => (
            <button
              key={f}
              type="button"
              className={botao.secundario}
              onClick={() =>
                baixarImagemQR(matriz, f, `qr-${tipo.id}`).then(
                  () => setErroImagem(null),
                  () => setErroImagem('Não deu para criar a imagem neste navegador. Tente o SVG ou use outro navegador.'),
                )
              }
            >
              Baixar {f.toUpperCase()}
            </button>
          ))}
        </div>
      )}
      {erroImagem && <Aviso tipo="ruim">{erroImagem}</Aviso>}
    </>
  )

  if (dados.tipo !== 'chaveiro') {
    const desligado = dados.tipo === 'placa' && !dados.config.placa.qr.ativo
    return (
      <>
        <Titulo>{PERGUNTA[tipo.id] ?? 'O que o QR guarda?'}</Titulo>
        {desligado && <Aviso tipo="atencao">O QR está desligado nesta placa. Ligue em Aparência, no ajuste "QR".</Aviso>}
        {campos}
        {retorno}
        <Bloco titulo="Trocar o tipo de QR" resumo={tipo.nome}>
          {tipos}
        </Bloco>
      </>
    )
  }

  const c = dados.config.chaveiro
  const total = nomesDe(dados).length
  return (
    <>
      <Titulo>Quais nomes?</Titulo>
      <Ativo rotulo="Texto no chaveiro" valor={c.titulo.ativo} mudar={(ativo) => mudar(comConfig(dados, { ...c, titulo: { ...c.titulo, ativo } }))} />
      {c.titulo.ativo && (
        <CampoTexto
          rotulo="Um por linha"
          linhas={6}
          dica={'Ana\nBruno\nMarcela'}
          valor={dados.config.nomes}
          mudar={(nomes) => mudar({ tipo: 'chaveiro', config: { ...dados.config, nomes } })}
          ajuda={`${total} ${total === 1 ? 'chaveiro' : 'chaveiros'}, de até ${MAX_NOMES}. Nomes compridos ficam com a letra menor para caber.`}
        />
      )}
      <Ativo rotulo="Colocar também um QR" valor={c.qr.ativo} mudar={(ativo) => mudar(comConfig(dados, { ...c, qr: { ...c.qr, ativo } }))} />
      {c.qr.ativo && (
        <>
          {tipos}
          {campos}
          {retorno}
        </>
      )}
    </>
  )
}

/** Título do passo. Recebe o foco ao trocar de passo, para o leitor de tela anunciar. */
export function Titulo({ children }: { children: string }) {
  return (
    <h2 tabIndex={-1} className="text-2xl leading-8 font-bold tracking-tight outline-none">
      {children}
    </h2>
  )
}
