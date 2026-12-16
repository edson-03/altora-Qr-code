export type Resultado = { ok: true; texto: string } | { ok: false; erro: string }

export const sucesso = (texto: string): Resultado => ({ ok: true, texto })
export const falha = (erro: string): Resultado => ({ ok: false, erro })
