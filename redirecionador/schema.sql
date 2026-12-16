-- Códigos do QR dinâmico. Nenhum dado do visitante é guardado.
CREATE TABLE IF NOT EXISTS codigos (
  codigo TEXT PRIMARY KEY,
  nome TEXT NOT NULL DEFAULT '',
  destino TEXT NOT NULL,
  ativo INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL
);

-- Leituras por dia (data UTC no formato AAAA-MM-DD).
CREATE TABLE IF NOT EXISTS leituras (
  codigo TEXT NOT NULL REFERENCES codigos(codigo),
  dia TEXT NOT NULL,
  total INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (codigo, dia)
);
