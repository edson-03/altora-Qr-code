# Contexto do projeto

Estado atual e decisões já tomadas. Leia antes de começar uma etapa e atualize ao terminar.

## Estado

| Etapa | Situação | Commit |
|---|---|---|
| 0. Base do projeto | concluída | `9e3ad3f` |
| 1. Conteúdo do QR | concluída | `e66a147` |
| 2. Plaquinha em STL | concluída | `1d3cefd` |
| 3. 3MF em duas cores e prévia | concluída | "Etapa 3" no git log |
| Marco: primeira peça impressa e lida | próximo passo (impressão, com o usuário) | — |

`docs/engenharia-reversa-qrcodeon.md` ainda não está na pasta.

## Decisões fora do PLANO.md

**Bibliotecas extras**
- `opentype.js` + `@types/opentype.js`: transformam o texto em contornos para o relevo.
- `@fontsource/roboto`: fonte Roboto Bold (`files/roboto-latin-700-normal.woff`), licença livre, com acentos.
- `@testing-library/react` + `jsdom`: testes da interface.

**Conteúdo do QR**
- Pix: o usuário escolhe o tipo da chave (CPF/CNPJ, telefone, e-mail, aleatória). Telefone vira `+55...`. Nome até 25 e cidade até 15 caracteres, sem acentos. Identificador `***`. Conferido com o exemplo do manual do Banco Central (CRC `1D3D`).
- WhatsApp: só números do Brasil; com 10 ou 11 dígitos, acrescenta 55.
- Google: o usuário cola o link "Pedir avaliações" do Perfil da Empresa.
- Link: acrescenta `https://` se faltar; aceita só http e https.

**Geometria**
- Linha 0 da matriz fica no alto (Y maior), coluna 0 em X = 0. Assim o QR não sai espelhado.
- Cada módulo escuro cresce 0,01 mm para cada lado, para os toques diagonais formarem malha fechada.
- Texto: letra com 12% da largura, reduzida se não couber entre as margens de 4 módulos. Aviso abaixo de 4 mm. A faixa do texto tem o dobro da altura da letra e fica embaixo do QR.
- O semáforo do módulo vermelho só avisa; o que bloqueia a geração são medidas fora da faixa.
- A peça é gerada no Web Worker cerca de 0,5 s depois da última alteração. Cada pedido tem um número, para respostas antigas não se misturarem.
- `gerarPlaca` devolve a peça unida (STL) e as partes `base` e `qr` (QR + texto), alinhadas, para o 3MF.

**3MF e cores**
- 3MF padrão em mm: objetos de malha "Base" e "QR" e um objeto "Plaquinha" com os dois como componentes, para o fatiador abrir como um objeto com duas partes. As cores vão como material básico, e o fatiador pode ignorá-las.
- Aviso de contraste abaixo de 3:1 (luminância da WCAG) e de QR mais claro que o fundo.
- Peso: volume × 1,24 g/cm³, peça maciça, total e por parte.

## Mapa do código

- `src/qr/`: uma função pura por tipo (`link`, `whatsapp`, `instagram`, `google`, `pix`, `wifi`), `matriz.ts` (correção M, margem 4) e `catalogo.ts` (campos de cada tipo para o formulário).
- `src/geometria/medidas.ts`: limites, validação, vírgula decimal, semáforo e retângulos do QR.
- `src/geometria/texto.ts`: contornos do texto a partir da fonte.
- `src/geometria/placa.ts`: base + relevo com manifold-3d, unidos em uma peça.
- `src/geometria/worker.ts` e `cliente.ts`: geração no Web Worker.
- `src/geometria/cores.ts`: contraste, avisos de cor e peso em PLA.
- `src/exportar/stl.ts`: STL binário. `src/exportar/tresmf.ts`: 3MF com fflate.
- `src/telas/TelaCriar.tsx`: formulário e QR. `src/componentes/Plaquinha.tsx`: controles, cores, avisos, peso e downloads. `src/componentes/Previa3D.tsx`: prévia com three e OrbitControls, desenhada só quando algo muda.

## Armadilhas já resolvidas

- manifold-3d 4: `Module()` seguido de `setup()`; no navegador, passar `locateFile` com a URL de `manifold-3d/manifold.wasm?url`.
- O manifold-3d só preenche contornos no sentido anti-horário. `texto.ts` inverte os contornos da fonte quando a área total sai negativa.
- O build avisa sobre `node:module` no manifold-3d. Esse trecho só roda no Node e não afeta o navegador.
- Testes de geometria rodam com `// @vitest-environment node` e leem a fonte do `node_modules`.
- O jsdom não tem WebGL: a prévia só é montada quando existe peça, e os testes da interface nunca chegam lá.
- `zipSync` do fflate devolve um tipo genérico demais para `Blob`; `tresmf.ts` converte o tipo com `as`.
- O build avisa que o JS principal passa de 500 kB, por causa do three. Para uso local isso não atrapalha.
