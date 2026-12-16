import type { ConteudoSalvo } from '../dados/projetos.ts'
import { tiposQR, type Campo } from '../qr/catalogo.ts'
import { estiloEntrada } from './estilos.ts'
import { Ativo, Bloco, CampoTexto } from './Formulario.tsx'
import { campoOpcional } from './useConteudoQR.ts'

/** Ajuda curta embaixo do campo, por tipo e nome. */
const AJUDA: Record<string, string> = {
  'link.endereco': 'Pode colar com ou sem https://',
  'google.link': 'No Perfil da Empresa, toque em "Pedir avaliações" e copie.',
  'wifi.rede': 'Escreva igual aparece no celular.',
  'wifi.senha': 'Fica só neste navegador.',
}

/** Os campos do tipo de QR escolhido. Os que quase ninguém muda ficam em "Mais opções". */
export function CamposQR({ conteudo, mudar }: { conteudo: ConteudoSalvo; mudar: (c: ConteudoSalvo) => void }) {
  const tipo = tiposQR.find((t) => t.id === conteudo.tipoId) ?? tiposQR[0]
  const campo = (c: Campo, i: number) => (
    <CampoQR
      key={`${tipo.id}-${c.nome}`}
      campo={c}
      ajuda={AJUDA[`${tipo.id}.${c.nome}`]}
      grande={i === 0}
      valor={conteudo.valores[c.nome] ?? ''}
      mudar={(v) => mudar({ ...conteudo, valores: { ...conteudo.valores, [c.nome]: v } })}
    />
  )
  const extras = tipo.campos.filter(campoOpcional)
  return (
    <div className="space-y-5">
      {tipo.campos.filter((c) => !campoOpcional(c)).map(campo)}
      {extras.length > 0 && (
        <Bloco key={tipo.id} titulo="Mais opções" resumo={extras.map((c) => c.rotulo.replace(' (opcional)', '')).join(', ')}>
          {extras.map((c) => campo(c, 1))}
        </Bloco>
      )}
    </div>
  )
}

function CampoQR({ campo, ajuda, grande, valor, mudar }: { campo: Campo; ajuda?: string; grande: boolean; valor: string; mudar: (v: string) => void }) {
  if (campo.tipo === 'caixa') return <Ativo rotulo={campo.rotulo} valor={valor === 'sim'} mudar={(v) => mudar(v ? 'sim' : '')} />
  if (campo.tipo === 'selecao') {
    return (
      <label className="block">
        <span className="text-[0.9375rem] font-semibold">{campo.rotulo}</span>
        <select className={estiloEntrada} value={valor} onChange={(e) => mudar(e.target.value)}>
          {campo.opcoes?.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.rotulo}
            </option>
          ))}
        </select>
      </label>
    )
  }
  return <CampoTexto rotulo={campo.rotulo} valor={valor} mudar={mudar} dica={campo.dica} ajuda={ajuda} linhas={campo.tipo === 'area' ? 3 : undefined} grande={grande} />
}
