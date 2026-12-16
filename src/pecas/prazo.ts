const diaLocal = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Dias de hoje até o prazo (AAAA-MM-DD). Negativo se já passou. */
export function diasAte(prazo: string, hoje = new Date()): number {
  return Math.round((Date.parse(`${prazo}T00:00:00Z`) - Date.parse(`${diaLocal(hoje)}T00:00:00Z`)) / 86_400_000)
}

/** "hoje", "amanhã", "em 20/12" ou "atrasada desde 10/12". */
export function textoPrazo(prazo: string, hoje = new Date()): string {
  const dias = diasAte(prazo, hoje)
  const [, mes, dia] = prazo.split('-')
  if (dias < 0) return `atrasada desde ${dia}/${mes}`
  return dias === 0 ? 'hoje' : dias === 1 ? 'amanhã' : `em ${dia}/${mes}`
}
