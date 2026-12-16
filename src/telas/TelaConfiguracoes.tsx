import { useState, type ReactNode } from 'react'
import { Aviso } from '../componentes/Aviso.tsx'
import { CampoNumero } from '../componentes/CampoNumero.tsx'
import { botao, estiloArquivo, estiloPagina, estiloPainel, estiloTitulo } from '../componentes/estilos.ts'
import { importarBackup, montarBackup, validarBackup, type Backup } from '../dados/backup.ts'
import { lerMesa, lerPrecoKg, LIMITE_MESA, salvarMesa, salvarPrecoKg } from '../dados/configuracoes.ts'
import { banco } from '../dados/projetos.ts'
import { baixarArquivo } from '../exportar/baixar.ts'
import type { Mesa } from '../geometria/layout.ts'

const mesaValida = (m: Mesa) => [m.largura, m.profundidade].every((v) => Number.isFinite(v) && v >= LIMITE_MESA.min && v <= LIMITE_MESA.max)
const pecas = (n: number) => `${n} ${n === 1 ? 'peça' : 'peças'}`

function Painel({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className={`${estiloPainel} mt-5 max-w-3xl space-y-3.5`}>
      <h2 className="text-xl font-bold">{titulo}</h2>
      {children}
    </section>
  )
}

export function TelaConfiguracoes() {
  const [mesa, setMesa] = useState(lerMesa)
  const [preco, setPreco] = useState(lerPrecoKg)
  const [mensagem, setMensagem] = useState<Record<string, string>>({})

  const mudarMesa = (patch: Partial<Mesa>) => {
    const nova = { ...mesa, ...patch }
    setMesa(nova)
    const ok = mesaValida(nova)
    if (ok) salvarMesa(nova)
    setMensagem({
      mesa: ok
        ? 'Salvo neste navegador.'
        : `Use valores de ${LIMITE_MESA.min} a ${LIMITE_MESA.max} mm. Enquanto isso, vale o último tamanho salvo.`,
    })
  }
  const mudarPreco = (v: number) => {
    setPreco(v)
    if (v > 0) salvarPrecoKg(v)
    setMensagem({ preco: v > 0 ? 'Salvo neste navegador.' : 'Use um valor maior que zero. Enquanto isso, vale o último preço salvo.' })
  }
  const recado = (chave: string) => (
    <p role="status" className="text-sm text-tinta-suave empty:hidden">
      {mensagem[chave]}
    </p>
  )

  return (
    <main className={estiloPagina}>
      <h1 className={estiloTitulo}>Ajustes</h1>
      <Painel titulo="Mesa da impressora">
        <p className="text-sm text-tinta-suave">Usada para avisar quando a peça não cabe.</p>
        <div className="grid max-w-md grid-cols-2 items-end gap-3">
          <CampoNumero rotulo="Largura (mm)" valor={mesa.largura} mudar={(largura) => mudarMesa({ largura })} />
          <CampoNumero rotulo="Profundidade (mm)" valor={mesa.profundidade} mudar={(profundidade) => mudarMesa({ profundidade })} />
        </div>
        {recado('mesa')}
      </Painel>
      <Painel titulo="Filamento">
        <div className="max-w-52">
          <CampoNumero rotulo="Preço por quilo" unidade="R$" valor={preco} mudar={mudarPreco} />
        </div>
        <p className="text-sm text-tinta-suave">Já vem preenchido no cálculo do preço de venda das peças novas.</p>
        {recado('preco')}
      </Painel>
      <PainelBackup aoTrocarMesa={setMesa} />
    </main>
  )
}

function PainelBackup({ aoTrocarMesa }: { aoTrocarMesa: (m: Mesa) => void }) {
  const [aviso, setAviso] = useState<{ erro: boolean; texto: string } | null>(null)
  const [lido, setLido] = useState<Backup | null>(null)
  // Muda a cada importação, para o campo de arquivo voltar a ficar vazio.
  const [vez, setVez] = useState(0)

  const tentar = async (fazer: () => Promise<string>) => {
    try {
      setAviso({ erro: false, texto: await fazer() })
    } catch (e) {
      setAviso({ erro: true, texto: `Não deu certo: ${e instanceof Error ? e.message : e}. Tente de novo.` })
    }
  }

  const exportar = () =>
    tentar(async () => {
      const backup = await montarBackup(banco, lerMesa())
      baixarArquivo(JSON.stringify(backup, null, 2), `backup-gerador-qr-3d-${backup.exportadoEm.slice(0, 10)}.json`, 'application/json')
      return `Backup com ${pecas(backup.projetos.length)} exportado.`
    })

  const lerArquivo = async (arquivo: File | undefined) => {
    setLido(null)
    setAviso(null)
    if (!arquivo) return
    let json: unknown
    try {
      json = JSON.parse(await arquivo.text())
    } catch {
      setAviso({ erro: true, texto: 'O arquivo não é um JSON válido. Escolha o arquivo .json exportado em Ajustes.' })
      return
    }
    const r = validarBackup(json)
    if (r.ok) setLido(r.backup)
    else setAviso({ erro: true, texto: r.erro })
  }

  const importar = async (modo: 'adicionar' | 'substituir') => {
    if (!lido) return
    if (modo === 'substituir') {
      const ok = window.confirm(
        `Isso apaga ${pecas(await banco.projetos.count())} deste navegador e coloca ${pecas(lido.projetos.length)} do backup, além do tamanho da mesa. Não dá para desfazer. Continuar?`,
      )
      if (!ok) return
    }
    await tentar(async () => {
      await importarBackup(banco, lido, modo)
      if (modo === 'substituir' && mesaValida(lido.mesa)) {
        salvarMesa(lido.mesa)
        aoTrocarMesa(lido.mesa)
      }
      setLido(null)
      setVez((v) => v + 1)
      return `${pecas(lido.projetos.length)} do backup em Produção.`
    })
  }

  return (
    <Painel titulo="Backup">
      <p>As peças ficam só neste navegador. Exporte um backup para guardar ou levar para outro.</p>
      <Aviso tipo="atencao">O arquivo pode ter senhas de Wi-Fi e chaves Pix das suas peças. Guarde em lugar seguro e não compartilhe.</Aviso>
      <button type="button" onClick={exportar} className={botao.secundario}>
        Exportar backup
      </button>
      <label className="block">
        <span className="text-[0.9375rem] font-semibold">Importar backup</span>
        <input key={vez} type="file" className={estiloArquivo} accept=".json,application/json" onChange={(e) => lerArquivo(e.target.files?.[0])} />
      </label>
      {aviso && <Aviso tipo={aviso.erro ? 'ruim' : 'bom'}>{aviso.texto}</Aviso>}
      {lido && (
        <Aviso tipo="instrucao">
          <p>
            Backup válido com <strong>{pecas(lido.projetos.length)}</strong>, exportado em{' '}
            {new Date(lido.exportadoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => importar('adicionar')} className={botao.forte}>
              Adicionar às minhas peças
            </button>
            <button type="button" onClick={() => importar('substituir')} className={botao.perigo}>
              Substituir tudo
            </button>
          </div>
        </Aviso>
      )}
    </Painel>
  )
}
