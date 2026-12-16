/** Classes visuais compartilhadas. As cores vêm do @theme em src/index.css. */

export const estiloEntrada =
  'mt-1 w-full min-h-12 rounded-controle border border-contorno bg-superficie px-3 py-2 placeholder:text-tinta-suave/80'
export const estiloArquivo =
  'mt-1 block w-full text-sm file:mr-3 file:min-h-alvo file:cursor-pointer file:rounded-controle file:border file:border-solid file:border-contorno file:bg-superficie file:px-4 file:font-semibold file:text-tinta hover:file:bg-fundo'
export const estiloPainel = 'rounded-bloco border border-linha bg-superficie p-4 md:p-5'
export const estiloPagina = 'mx-auto w-full max-w-[72rem] px-4 pt-6 pb-10 md:px-6 md:pt-8 md:pb-12'
export const estiloTitulo = 'text-[1.75rem] leading-9 font-extrabold tracking-tight text-balance md:text-[2.125rem] md:leading-10'

/** Opção de um grupo: tamanho, cor, formato, tipo de QR. */
export const estiloOpcao =
  'min-h-13 cursor-pointer rounded-lg border border-contorno bg-superficie px-2.5 py-2 font-semibold hover:bg-fundo aria-pressed:border-marca aria-pressed:bg-fita aria-pressed:ring-1 aria-pressed:ring-marca'

const botaoBase =
  'inline-flex min-h-alvo w-fit cursor-pointer items-center justify-center rounded-controle border px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:border-linha disabled:bg-fundo disabled:text-tinta-suave'

export const botao = {
  /** Laranja: a ação mais importante, uma por tela. Letra grande para o branco ser legível. */
  principal: `${botaoBase} min-h-13 border-acao bg-acao text-[1.1875rem] font-bold text-sobre-acao enabled:hover:border-acao-forte enabled:hover:bg-acao-forte`,
  /** Petróleo: ação importante que se repete. */
  forte: `${botaoBase} border-marca bg-marca text-sobre-marca enabled:hover:brightness-125`,
  secundario: `${botaoBase} border-contorno bg-superficie text-tinta enabled:hover:bg-fundo`,
  /** Só texto, para ações menores. */
  texto: `${botaoBase} border-transparent px-2 text-marca enabled:hover:bg-fita`,
  /** Apagar ou substituir. */
  perigo: `${botaoBase} border-ruim bg-superficie text-ruim enabled:hover:bg-ruim-fundo`,
  perigoTexto: `${botaoBase} border-transparent px-2 text-ruim enabled:hover:bg-ruim-fundo`,
}
