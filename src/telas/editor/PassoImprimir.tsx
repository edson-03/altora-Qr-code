import { useState } from 'react'
import { Aviso } from '../../componentes/Aviso.tsx'
import { CampoNumero } from '../../componentes/CampoNumero.tsx'
import { botao } from '../../componentes/estilos.ts'
import { Bloco, CampoTexto } from '../../componentes/Formulario.tsx'
import { Semaforo } from '../../componentes/Semaforo.tsx'
import { IconeSituacao } from '../../componentes/Situacao.tsx'
import type { ConfigProjeto } from '../../dados/projetos.ts'
import type { DadosPedido } from '../../pecas/edicao.ts'
import type { Correcao, Item } from '../../pecas/exame.ts'
import { configDe } from '../../pecas/modelos.ts'
import { calcularPreco, reais } from '../../pecas/preco.ts'
import type { Gerada } from '../../pecas/usePecaGerada.ts'
import { Titulo } from './PassoConteudo.tsx'

const fmt = (n: number, casas = 2) => n.toFixed(casas).replace('.', ',')
const BOTAO: Record<Correcao, string> = {
  preencher: 'Preencher',
  aumentar: 'Aumentar',
  cores: 'Corrigir',
  espessura: 'Corrigir',
}

/** Passo 3: conferência, pausa do NFC, medidas, pedido e preço. */
export function PassoImprimir({
  dados,
  itens,
  gerada,
  gerando,
  pronta,
  ladoQR,
  corrigir,
  pedido,
  mudarPedido,
  guardada,
  pendente,
  guardar,
}: {
  dados: ConfigProjeto
  itens: Item[]
  gerada: Gerada | null
  gerando: boolean
  /** Dá para baixar o arquivo? */
  pronta: boolean
  /** Módulos do QR com a margem. */
  ladoQR: number
  corrigir: (c: Correcao) => void
  pedido: DadosPedido
  mudarPedido: (p: Partial<DadosPedido>) => void
  /** A peça já está em Produção. */
  guardada: boolean
  pendente: boolean
  guardar: (comoNova: boolean) => Promise<string | null>
}) {
  const [erro, setErro] = useState<string | null>(null)
  const salvar = async (comoNova: boolean) => setErro(await guardar(comoNova))
  const bloqueada = itens.some((i) => i.bloqueia)
  return (
    <>
      <Titulo>{bloqueada ? 'Falta pouco para imprimir' : 'Tudo certo para imprimir?'}</Titulo>
      <ul aria-label="Conferência">
        {itens.map((i) => (
          <li key={i.titulo + (i.detalhe ?? '')} className="flex items-start gap-2.5 border-t border-linha py-2.5 first:border-0">
            <span className="mt-0.5">
              <IconeSituacao nivel={i.nivel} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{i.titulo}</p>
              {i.detalhe && <p className="text-sm text-tinta-suave">{i.detalhe}</p>}
            </div>
            {i.correcao && (
              <button type="button" className={botao.secundario} onClick={() => corrigir(i.correcao!)}>
                {BOTAO[i.correcao]}
              </button>
            )}
          </li>
        ))}
      </ul>

      {gerada?.nfc && (
        <section aria-label="Pausa para o NFC" className="space-y-1 rounded-bloco border-[1.5px] border-marca p-4">
          <h3 className="font-bold">Pausa para o NFC</h3>
          <p className="font-mono text-2xl font-semibold">{fmt(gerada.nfc.z1)} mm</p>
          <p className="text-sm">
            Pause depois da camada nº {gerada.nfc.camadaPausa}, com camadas de {fmt(configDe(dados)!.nfc.camada)} mm. Coloque o chip na cavidade e continue.
          </p>
          <p className="text-sm text-tinta-suave">
            Cavidade de {fmt(gerada.nfc.diametroCavidade)} mm, de {fmt(gerada.nfc.z0)} a {fmt(gerada.nfc.z1)} mm de altura. A conta supõe a primeira camada
            igual às outras; se no fatiador ela for diferente, confira a pausa lá.
          </p>
        </section>
      )}

      {gerada?.baixarSTL && (
        <button type="button" className={botao.secundario} disabled={!pronta} onClick={gerada.baixarSTL}>
          Baixar STL (1 peça, uma cor)
        </button>
      )}

      <div>
        <Bloco titulo="Guardar como pedido" resumo={guardada ? (pendente ? 'alterações não guardadas' : 'guardada') : undefined} aberto>
          <CampoTexto rotulo="Nome da peça" valor={pedido.nome} mudar={(nome) => mudarPedido({ nome })} />
          <div className="grid grid-cols-2 gap-3">
            <CampoTexto rotulo="Cliente (opcional)" valor={pedido.cliente} mudar={(cliente) => mudarPedido({ cliente })} />
            <CampoTexto rotulo="Entrega (opcional)" tipo="date" valor={pedido.prazo} mudar={(prazo) => mudarPedido({ prazo })} />
          </div>
          <CampoNumero rotulo="Quantidade" unidade="" valor={pedido.quantidade} mudar={(quantidade) => mudarPedido({ quantidade })} />
          <CampoTexto rotulo="Observação (opcional)" dica="Ex.: PLA fosco" valor={pedido.observacao} mudar={(observacao) => mudarPedido({ observacao })} />
          {erro && <Aviso tipo="ruim">{erro}</Aviso>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={botao.forte} disabled={guardada && !pendente} onClick={() => salvar(false)}>
              {guardada ? 'Guardar alterações' : 'Guardar na produção'}
            </button>
            {guardada && (
              <button type="button" className={botao.secundario} onClick={() => salvar(true)}>
                Guardar como nova
              </button>
            )}
          </div>
        </Bloco>

        <Bloco titulo="Medidas e peso" resumo={gerada ? `${fmt(gerada.gramas, 1)} g${gerando ? ' (atualizando…)' : ''}` : undefined}>
          {gerada ? <Ficha gerada={gerada} dados={dados} ladoQR={ladoQR} /> : <p className="text-sm text-tinta-suave">Aparece quando a peça estiver pronta.</p>}
        </Bloco>

        <Bloco titulo="Calcular preço de venda">
          <Preco gerada={gerada} dados={dados} pedido={pedido} mudarPedido={mudarPedido} />
        </Bloco>
      </div>
    </>
  )
}

const Linha = ({ nome, valor, total }: { nome: string; valor: string; total?: boolean }) => (
  <div className={`flex justify-between gap-3 ${total ? 'border-t border-contorno pt-2 text-lg font-bold' : ''}`}>
    <dt>{nome}</dt>
    <dd className="text-right font-mono tabular-nums">{valor}</dd>
  </div>
)

function Ficha({ gerada, dados, ladoQR }: { gerada: Gerada; dados: ConfigProjeto; ladoQR: number }) {
  const { largura, altura, espessuraTotal } = gerada.medidas
  return (
    <>
      {gerada.modulo !== null && (
        <Semaforo modulo={gerada.modulo} ajuste={dados.tipo === 'plaquinha' ? 'a largura' : 'o QR'} detalhe={`${ladoQR} módulos com a margem`} />
      )}
      <dl className="space-y-1.5 rounded-lg bg-fundo px-4 py-3.5">
        <Linha nome="Medidas" valor={`${fmt(largura)} × ${fmt(altura)} × ${fmt(espessuraTotal)} mm`} />
        {gerada.lote && <Linha nome="Chaveiros" valor={String(gerada.lote.total)} />}
        {gerada.pesos.map((p) => (
          <Linha key={p.nome} nome={p.nome} valor={`${fmt(p.gramas, 1)} g`} />
        ))}
        {gerada.lote && gerada.lote.total > 1 && <Linha nome="Cada um, em média" valor={`${fmt(gerada.gramas / gerada.lote.total, 1)} g`} />}
        <Linha total nome="Peso em PLA" valor={`${fmt(gerada.gramas, 1)} g`} />
      </dl>
      <p className="text-sm text-tinta-suave">Estimativa para peça maciça.</p>
    </>
  )
}

function Preco({ gerada, dados, pedido, mudarPedido }: { gerada: Gerada | null; dados: ConfigProjeto; pedido: DadosPedido; mudarPedido: (p: Partial<DadosPedido>) => void }) {
  const { venda, quantidade } = pedido
  const trocar = (patch: Partial<typeof venda>) => mudarPedido({ venda: { ...venda, ...patch } })
  const validos = [venda.precoKg, venda.outros, venda.ganho].every((v) => Number.isFinite(v) && v >= 0)
  const conta = gerada && validos ? calcularPreco(gerada.gramas, venda) : null
  return (
    <>
      <div className="grid grid-cols-2 items-end gap-3">
        <CampoNumero rotulo="Filamento, por kg" unidade="R$" valor={venda.precoKg} mudar={(precoKg) => trocar({ precoKg })} />
        <CampoNumero rotulo="Outros custos" unidade="R$" valor={venda.outros} mudar={(outros) => trocar({ outros })} />
        <CampoNumero rotulo="Quanto quer ganhar" unidade="%" valor={venda.ganho} mudar={(ganho) => trocar({ ganho })} />
      </div>
      {conta ? (
        <dl className="space-y-1.5 rounded-lg bg-fundo px-4 py-3.5">
          <Linha nome={`Material (${fmt(gerada!.gramas, 1)} g)`} valor={reais(conta.material)} />
          <Linha nome="Máquina, chip, embalagem" valor={reais(venda.outros)} />
          <Linha nome={`Seu ganho (${String(venda.ganho).replace('.', ',')}%)`} valor={reais(conta.ganho)} />
          <Linha total nome={`Preço por ${dados.tipo === 'chaveiro' ? 'lote' : 'peça'}`} valor={reais(conta.total)} />
          {quantidade > 1 && <Linha nome={`${quantidade} unidades`} valor={reais(conta.total * quantidade)} />}
        </dl>
      ) : (
        <p className="text-sm text-tinta-suave">{validos ? 'O preço aparece quando a peça estiver pronta.' : 'Use números iguais ou maiores que zero.'}</p>
      )}
      <p className="text-sm text-tinta-suave">Comece pelo seu custo real: o preço do filamento fica em Ajustes.</p>
    </>
  )
}
