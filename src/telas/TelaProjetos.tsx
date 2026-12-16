import { useEffect, useState } from 'react'
import { lerMesa, LIMITE_MESA, salvarMesa } from '../dados/configuracoes.ts'
import { importarBackup, montarBackup, validarBackup, type Backup } from '../dados/backup.ts'
import {
  apagarProjeto,
  atualizarProjeto,
  banco,
  duplicarProjeto,
  ETAPAS,
  listarProjetos,
  NOMES_ETAPAS,
  NOMES_TIPOS,
  type Etapa,
  type Projeto,
} from '../dados/projetos.ts'

const estiloEntrada = 'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2'
const data = (iso: string) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

type Aviso = { erro: boolean; texto: string } | null

export function TelaProjetos({ abrir }: { abrir: (p: Projeto) => void }) {
  const [busca, setBusca] = useState('')
  const [etapa, setEtapa] = useState<Etapa | ''>('')
  const [projetos, setProjetos] = useState<Projeto[] | null>(null)
  const [versao, setVersao] = useState(0)
  const [aviso, setAviso] = useState<Aviso>(null)
  const [backupLido, setBackupLido] = useState<Backup | null>(null)

  const recarregar = () => setVersao((v) => v + 1)

  useEffect(() => {
    let ativo = true
    listarProjetos(banco, busca, etapa)
      .then((lista) => ativo && setProjetos(lista))
      .catch((e) => ativo && setAviso({ erro: true, texto: `Não consegui ler os projetos: ${e instanceof Error ? e.message : e}` }))
    return () => {
      ativo = false
    }
  }, [busca, etapa, versao])

  const acao = async (fazer: () => Promise<unknown>, texto: string) => {
    try {
      await fazer()
      setAviso({ erro: false, texto })
      recarregar()
    } catch (e) {
      setAviso({ erro: true, texto: `${e instanceof Error ? e.message : e}` })
    }
  }

  const apagar = (p: Projeto) => {
    if (window.confirm(`Apagar o projeto "${p.nome}"? Isso não pode ser desfeito.`)) {
      acao(() => apagarProjeto(banco, p.id!), `Projeto "${p.nome}" apagado.`)
    }
  }

  const exportar = async () => {
    const ok = window.confirm(
      'O backup pode conter senhas de Wi-Fi e chaves Pix dos seus projetos. Guarde o arquivo em lugar seguro e não compartilhe. Exportar?',
    )
    if (!ok) return
    const backup = await montarBackup(banco, lerMesa())
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `backup-gerador-qr-3d-${backup.exportadoEm.slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setAviso({ erro: false, texto: `Backup com ${backup.projetos.length} projeto(s) exportado.` })
  }

  const lerArquivo = async (arquivo: File | undefined) => {
    setBackupLido(null)
    if (!arquivo) return
    let json: unknown
    try {
      json = JSON.parse(await arquivo.text())
    } catch {
      setAviso({ erro: true, texto: 'O arquivo não é um JSON válido. Escolha o arquivo .json exportado na tela Projetos.' })
      return
    }
    const r = validarBackup(json)
    if (!r.ok) {
      setAviso({ erro: true, texto: r.erro })
      return
    }
    setAviso(null)
    setBackupLido(r.backup)
  }

  const importar = async (modo: 'adicionar' | 'substituir') => {
    if (!backupLido) return
    if (modo === 'substituir') {
      const atuais = await banco.projetos.count()
      const ok = window.confirm(
        `Isso apaga os ${atuais} projeto(s) deste navegador e coloca os ${backupLido.projetos.length} do backup, além do tamanho da mesa. Continuar?`,
      )
      if (!ok) return
    }
    await acao(async () => {
      await importarBackup(banco, backupLido, modo)
      const { largura, profundidade } = backupLido.mesa
      const mesaValida = [largura, profundidade].every((v) => v >= LIMITE_MESA.min && v <= LIMITE_MESA.max)
      if (modo === 'substituir' && mesaValida) salvarMesa(backupLido.mesa)
    }, `${backupLido.projetos.length} projeto(s) importado(s).`)
    setBackupLido(null)
  }

  return (
    <section>
      <h2 className="text-xl font-semibold">Projetos</h2>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
        <label className="block">
          <span className="text-sm font-medium">Buscar por nome ou observação</span>
          <input className={estiloEntrada} value={busca} onChange={(e) => setBusca(e.target.value)} />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Etapa</span>
          <select className={estiloEntrada} value={etapa} onChange={(e) => setEtapa(e.target.value as Etapa | '')}>
            <option value="">Todas</option>
            {ETAPAS.map((e) => (
              <option key={e} value={e}>
                {NOMES_ETAPAS[e]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {aviso && (
        <p role={aviso.erro ? 'alert' : 'status'} className={`mt-4 rounded-md p-3 text-sm ${aviso.erro ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-900'}`}>
          {aviso.texto}
        </p>
      )}

      <ul className="mt-4 space-y-3">
        {projetos?.length === 0 && (
          <li className="rounded-md bg-slate-100 p-4 text-sm text-slate-600">
            {busca || etapa ? 'Nenhum projeto encontrado com esse filtro.' : 'Nenhum projeto salvo ainda. Salve um nas telas Criar ou Placas.'}
          </li>
        )}
        {projetos?.map((p) => (
          <li key={p.id} className="rounded-md border border-slate-200 bg-white p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-semibold">{p.nome}</h3>
              <span className="text-xs text-slate-500">
                {NOMES_TIPOS[p.tipo]} · criado {data(p.criadoEm)} · alterado {data(p.atualizadoEm)}
              </span>
            </div>
            <div className="mt-2 grid gap-3 sm:grid-cols-[auto_1fr]">
              <label className="block">
                <span className="text-sm font-medium">Etapa</span>
                <select
                  className={estiloEntrada}
                  value={p.etapa}
                  onChange={(e) => acao(() => atualizarProjeto(banco, p.id!, { etapa: e.target.value as Etapa }), 'Etapa alterada.')}
                >
                  {ETAPAS.map((e) => (
                    <option key={e} value={e}>
                      {NOMES_ETAPAS[e]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-medium">Observação</span>
                <input
                  className={estiloEntrada}
                  defaultValue={p.observacao}
                  onBlur={(e) =>
                    e.target.value !== p.observacao &&
                    acao(() => atualizarProjeto(banco, p.id!, { observacao: e.target.value }), 'Observação salva.')
                  }
                />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => abrir(p)} className="rounded-md bg-slate-900 px-3 py-1.5 text-sm text-white">
                Abrir
              </button>
              <button
                type="button"
                onClick={() => acao(() => duplicarProjeto(banco, p.id!), `Cópia de "${p.nome}" criada.`)}
                className="rounded-md border border-slate-900 px-3 py-1.5 text-sm"
              >
                Duplicar
              </button>
              <button type="button" onClick={() => apagar(p)} className="rounded-md border border-red-700 px-3 py-1.5 text-sm text-red-700">
                Apagar
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-8 border-t border-slate-200 pt-6">
        <h3 className="font-semibold">Backup</h3>
        <p className="mt-1 text-sm text-slate-600">
          Os projetos ficam só neste navegador. Exporte um backup para guardar ou levar para outro navegador.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" onClick={exportar} className="rounded-md bg-slate-900 px-4 py-2 text-white">
            Exportar backup
          </button>
          <label className="text-sm">
            <span className="font-medium">Importar backup: </span>
            <input type="file" accept=".json,application/json" onChange={(e) => lerArquivo(e.target.files?.[0])} />
          </label>
        </div>
        {backupLido && (
          <div className="mt-3 rounded-md bg-blue-50 p-3 text-sm text-blue-950">
            <p>
              Backup válido com <strong>{backupLido.projetos.length} projeto(s)</strong>, exportado em {data(backupLido.exportadoEm)}.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => importar('adicionar')} className="rounded-md bg-slate-900 px-3 py-1.5 text-white">
                Adicionar aos meus projetos
              </button>
              <button type="button" onClick={() => importar('substituir')} className="rounded-md border border-red-700 px-3 py-1.5 text-red-700">
                Substituir tudo
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
