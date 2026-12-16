import { DatabaseSync, type SQLInputValue } from 'node:sqlite'

/** Imita a parte do D1 que o serviço usa, sobre um SQLite em memória (o D1 também é SQLite). */
export function criarD1Falso(schema: string) {
  const db = new DatabaseSync(':memory:')
  db.exec(schema)
  const simples = (linha: unknown) => (linha ? { ...(linha as object) } : null)
  const preparar = (sql: string, valores: SQLInputValue[] = []) => ({
    bind: (...novos: SQLInputValue[]) => preparar(sql, novos),
    first: async () => simples(db.prepare(sql).get(...valores)),
    all: async () => ({ results: db.prepare(sql).all(...valores).map(simples) }),
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...valores).changes) } }),
  })
  return {
    prepare: (sql: string) => preparar(sql),
    colunas: (tabela: string) => db.prepare(`PRAGMA table_info(${tabela})`).all().map((c) => String(c.name)),
  }
}
export type D1Falso = ReturnType<typeof criarD1Falso>
