# Contexto do projeto

Estado atual e decisões já tomadas. Leia antes de começar uma etapa e atualize ao terminar.

## Estado

| Etapa | Situação | Commit |
|---|---|---|
| 0. Base do projeto | concluída | `9e3ad3f` |
| 1. Conteúdo do QR | concluída | `e66a147` |
| 2. Plaquinha em STL | concluída | `1d3cefd` |
| 3. 3MF em duas cores e prévia | concluída | `0015a1a` |
| Marco: primeira peça impressa e lida | **pendente**: o usuário ainda não tem impressora (vai comprar). Os padrões podem mudar depois do teste | — |
| 4A. Editor de placas: formas, elementos, cores, avisos | concluída | `ed206e2` |
| 4B. Furo, base de mesa, NFC e pausa | concluída; faltam os testes de impressão (encaixe do chip e leitura NFC através do plástico) | `ae2a219` |
| 5. Projetos e produção | concluída | `a77d6fb` |
| 6. Chaveiros | concluída; falta o teste de puxão da argola (precisa da impressora) | "Etapa 6" no git log |

`docs/engenharia-reversa-qrcodeon.md` ainda não está na pasta.

**Quando a impressora chegar:** ajustar a mesa em Configurações, fazer o marco (plaquinhas A, B e C e leitura com dois celulares) e imprimir de verdade o que foi conferido só no fatiador nas Etapas 2 e 3. Na Etapa 4: imprimir o disco de teste da cavidade, ajustar a folga, conferir o encaixe do chip e a leitura NFC através do plástico, e marcar esses itens no PLANO.md. Ajustar os padrões de largura e relevo conforme o resultado. Na Etapa 6: imprimir um chaveiro e dar um puxão firme na argola; se quebrar, aumentar `PAREDE_ARGOLA` ou a espessura padrão.

## Decisões fora do PLANO.md

**Bibliotecas extras**
- `opentype.js` + `@types/opentype.js`: transformam o texto em contornos para o relevo.
- `@fontsource/roboto`: fonte Roboto Bold (`files/roboto-latin-700-normal.woff`), licença livre, com acentos.
- `@testing-library/react` + `jsdom`: testes da interface.
- `fake-indexeddb` (só testes): IndexedDB para o jsdom, para testar o dexie de verdade.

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

**Editor de placas (4A)**
- Etapa 4 dividida em 4A e 4B a pedido do usuário.
- Posições em mm a partir do centro da placa, Y para cima. Título e subtítulo: Y é o centro da altura das maiúsculas.
- Caixa do QR inclui a margem de 4 módulos. Nenhum elemento pode cobrir o QR (só aviso); correção continua M.
- Cor 1 é sempre a base. Elementos da mesma cor viram uma parte; elemento na cor da base se funde à base. Partes: "Cor 1 (base)", "Cor 2"...
- Elementos são cortados no contorno da placa (e geram aviso), para nada ficar no ar.
- Mesmo relevo para todos os elementos.
- Ícone: SVG lido na tela com `SVGLoader` do three (precisa de DOMParser, que o worker não tem); os contornos vão prontos para o worker. Só preenchimentos; linhas só de contorno geram aviso.
- Mesa da impressora em `localStorage` (padrão 220 × 220); a conferência aceita girar a placa 90°.

**Furo, base de mesa e NFC (4B)**
- Furo: 5 mm (2 a 15), atravessa base e relevos. Entra nos avisos de sobreposição como elemento "Furo".
- Base de mesa: bloco de 25 × 10 mm, comprimento 60% da placa (mínimo 30), rasgo de 6 mm inclinado 10° para trás, largura = espessura da base + 0,4 mm. Sai como segundo objeto no 3MF, 5 mm à direita da placa, na cor 1. Aviso se algum elemento estiver nos 6 mm de baixo da placa.
- NFC: chip 25 mm + 0,6 mm de folga, 1 mm de espessura, camada 0,20. Fundo da cavidade em 3 camadas, profundidade arredondada para cima em camadas inteiras, teto de 3 camadas. Com os padrões: cavidade de 0,6 a 1,6 mm, base mínima 2,2 mm, pausa depois da camada nº 8.
- Bloqueiam a geração (cavidade atravessaria a peça): base fina demais, cavidade a menos de 1,5 mm da borda, furo a menos de 1,5 mm da cavidade.
- A conta da pausa supõe a primeira camada igual às outras; a tela avisa para conferir no fatiador.
- `dentroDoFormato` mora em `editor.ts` (a validação do NFC precisa dele); `layout.ts` importa de lá.
- `arquivo3MF` recebe uma lista de objetos, cada um com as suas partes e o seu item de impressão.

**Projetos e backup (5)**
- Projeto guarda nome, observação, tipo (`plaquinha`, `placa` ou `chaveiro`), etapa, datas e a configuração (conteúdo do QR + medidas/cores/elementos). Nada de arquivo 3D: ao abrir, a tela gera de novo.
- Telas Criar e Placas recebem `projeto` e `aoSalvar`. O estado da plaquinha subiu para `TelaCriar` (`EstadoPlaquinha`, números como texto).
- `App` guarda o projeto aberto e uma "sessão": abrir projeto ou clicar no menu recria a tela (e limpa o projeto aberto).
- Ao abrir, `completarConfigPlaca`/`completarPlaquinha` preenchem campos que faltarem com os padrões.
- Backup JSON: `app`, `versao: 1`, `exportadoEm`, `mesa`, `projetos`. Validação total antes de gravar; importação em transação. "Adicionar" não apaga nada; "Substituir tudo" pede confirmação e também restaura a mesa. Repetidos não são juntados.
- Exportar avisa que o arquivo pode ter senhas de Wi-Fi e chaves Pix.

**Chaveiros (6)**
- Formatos: círculo, retângulo arredondado e gota (novo tipo `gota` no editor: dois círculos unidos por `hull`, o grande embaixo; precisa ser mais alta que larga). Na gota, o raio da ponta é ajustado para o raio externo da argola e o furo fica na ponta.
- Argola: furo de 4 a 6 mm (padrão 5), parede de 2,5 mm em volta. No círculo e no retângulo vira uma aba redonda à esquerda ou em cima, entrando 2,5 mm na peça. A argola também existe na placa do editor (`argola` em `ConfigPlaca`, desligada por padrão).
- Texto com margem de 3 mm de cada lado (80% da largura no círculo e na gota). Nome comprido diminui a letra (`larguraMax` no elemento de texto); aviso abaixo de 4 mm com os nomes afetados.
- Lista de até 50 nomes, um por linha, linhas vazias ignoradas. Cada nome vira um chaveiro, todos com a mesma configuração.
- Distribuição na mesa em fileiras, 5 mm entre peças (`arranjo.ts`). Se não couber, aviso "cabem X de N" e o 3MF sai com todos; o usuário divide no fatiador.
- 3MF: um objeto por chaveiro, com o nome dele, e as partes por cor.
- `medidas` da placa do editor agora vêm da caixa da peça (inclui a aba da argola).
- Projeto tipo `chaveiro` guarda conteúdo do QR, configuração e o texto da lista de nomes.
- Peças comuns do formulário saíram de `TelaPlacas` para `componentes/Formulario.tsx`.

## Mapa do código

- `src/qr/`: uma função pura por tipo (`link`, `whatsapp`, `instagram`, `google`, `pix`, `wifi`), `matriz.ts` (correção M, margem 4) e `catalogo.ts` (campos de cada tipo para o formulário).
- `src/geometria/medidas.ts`: limites, validação, vírgula decimal, semáforo e retângulos do QR.
- `src/geometria/texto.ts`: contornos do texto a partir da fonte.
- `src/geometria/placa.ts`: base + relevo com manifold-3d, unidos em uma peça.
- `src/geometria/worker.ts` e `cliente.ts`: geração no Web Worker.
- `src/geometria/cores.ts`: contraste, avisos de cor e peso em PLA.
- `src/geometria/editor.ts`: tipos, padrões e validação da placa do editor. `layout.ts`: avisos de sobreposição, fora da placa e mesa. `svg.ts`: leitura do ícone. `placaEditor.ts`: geometria do editor, uma parte por cor, furo, cavidade NFC e base de mesa. `malhaTeste.ts`: funções de teste (malha fechada, caixa).
- `src/geometria/chaveiros.ts`: padrão do chaveiro, ajuste do texto e da gota, leitura dos nomes e geração do lote. `arranjo.ts`: distribuição em fileiras na mesa.
- `src/dados/configuracoes.ts`: tamanho da mesa no `localStorage`.
- `src/dados/projetos.ts`: tipos, banco dexie e operações dos projetos. `backup.ts`: montar, validar e importar backup.
- `src/exportar/stl.ts`: STL binário. `src/exportar/tresmf.ts`: 3MF com fflate.
- `src/componentes/useConteudoQR.ts` e `CamposQR.tsx`: formulário do QR, usado em Criar e Placas. `CampoNumero.tsx`: campo de mm com vírgula. `VistaCima.tsx`: vista 2D com as caixas.
- `src/telas/TelaPlacas.tsx`: editor de placas. `TelaConfiguracoes.tsx`: mesa. `TelaChaveiros.tsx`: chaveiros com lista de nomes. `src/componentes/Formulario.tsx`: blocos, seletores de cor/posição, editor de texto e download, usados em Placas e Chaveiros. `TelaProjetos.tsx`: lista, busca, etapas e backup. `src/componentes/SalvarProjeto.tsx`: salvar, salvar alterações, salvar como novo.
- `src/telas/TelaCriar.tsx`: formulário e QR. `src/componentes/Plaquinha.tsx`: controles, cores, avisos, peso e downloads. `src/componentes/Previa3D.tsx`: prévia com three e OrbitControls, desenhada só quando algo muda.

## Armadilhas já resolvidas

- manifold-3d 4: `Module()` seguido de `setup()`; no navegador, passar `locateFile` com a URL de `manifold-3d/manifold.wasm?url`.
- O manifold-3d só preenche contornos no sentido anti-horário. `texto.ts` inverte os contornos da fonte quando a área total sai negativa.
- O build avisa sobre `node:module` no manifold-3d. Esse trecho só roda no Node e não afeta o navegador.
- Testes de geometria rodam com `// @vitest-environment node` e leem a fonte do `node_modules`.
- O jsdom não tem WebGL: a prévia só é montada quando existe peça, e os testes da interface nunca chegam lá.
- `zipSync` do fflate devolve um tipo genérico demais para `Blob`; `tresmf.ts` converte o tipo com `as`.
- O build avisa que o JS principal passa de 500 kB, por causa do three. Para uso local isso não atrapalha.
- O worker atende três tipos de pedido (`plaquinha`, `editor` e `chaveiros`), com o mesmo esquema de número por pedido.
- O oxlint avisa `set-state-in-effect` nas telas com geração automática. É só aviso de estilo.
