# Redirecionador do QR dinâmico

Serviço pequeno (Cloudflare Worker + banco D1) que transforma um link curto em outro endereço.
O link curto vai gravado na peça; o destino você troca depois na tela "QR dinâmico" do aplicativo.

- `GET /q/<código>`: leva ao destino (302, sem cache) e soma uma leitura no dia. Nada do visitante é guardado.
- Código que não existe: página 404. Código desligado: página "QR desativado".
- `/api/...`: administração. Só funciona com o token.

## Rodar no seu computador

Dentro desta pasta (`redirecionador`), uma vez só:

```powershell
npm install
npm run banco:local
```

Crie o arquivo `.dev.vars` nesta pasta com o token que você quiser (ele não vai para o Git):

```
TOKEN_ADMIN=troque-por-um-texto-longo-e-aleatorio
```

Depois, sempre que for usar:

```powershell
npm run dev
```

O serviço fica em `http://localhost:8787`. No aplicativo (`npm run dev` na pasta principal), abra
"QR dinâmico", use esse endereço e o mesmo token.

Para testar a troca: crie um código, abra o link curto no navegador, troque o destino na tela e abra o
link curto de novo.

Testes: `npm test`. Eles rodam no Node com um SQLite em memória no lugar do D1 (o D1 também é SQLite).
O comportamento no runtime real da Cloudflare se confere com `npm run dev`.

Regra do runtime: `src/index.ts` só pode exportar o handler (`export default`). Funções e constantes
compartilhadas ficam em `src/regras.ts`.

## Publicar (só quando decidir)

Já publicado em `https://qr.altora3d.com.br` (DNS do altora3d.com.br na Cloudflare). Para publicar uma
nova versão, basta `npx wrangler deploy`. Passos da primeira publicação, para referência:

1. `npx wrangler login`
2. `npx wrangler d1 create redirecionador` e copie o `database_id` mostrado para o `wrangler.jsonc`.
3. `npx wrangler d1 execute redirecionador --remote --file=schema.sql`
4. `npx wrangler secret put TOKEN_ADMIN` (digite um token longo; não use o do computador).
5. `ORIGENS` só muda se o aplicativo deixar de rodar em `http://localhost:5173`.
6. `npx wrangler deploy`
7. O subdomínio vem de `routes` (`custom_domain`) no `wrangler.jsonc`: o deploy cria o DNS e o certificado.

Atenção: o endereço do serviço fica gravado nas peças. Se ele mudar ou sair do ar, todas as placas
com QR dinâmico param de funcionar. Confira os limites gratuitos atuais da Cloudflare antes de publicar.
