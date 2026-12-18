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
| 6. Chaveiros | concluída; falta o teste de puxão da argola (precisa da impressora) | `3dca13f` |
| 7. QR dinâmico | concluída e publicada em `https://qr.altora3d.com.br`; troca de destino testada pelo usuário no celular | `6af951a` |

`docs/engenharia-reversa-qrcodeon.md` ainda não está na pasta.

**Quando a impressora chegar:** ajustar a mesa em Ajustes, fazer o marco (plaquinhas A, B e C e leitura com dois celulares) e imprimir de verdade o que foi conferido só no fatiador nas Etapas 2 e 3. Na Etapa 4: imprimir o disco de teste da cavidade, ajustar a folga, conferir o encaixe do chip e a leitura NFC através do plástico, e marcar esses itens no PLANO.md. Ajustar os padrões de largura e relevo conforme o resultado. Na Etapa 6: imprimir um chaveiro e dar um puxão firme na argola; se quebrar, aumentar `PAREDE_ARGOLA` ou a espessura padrão.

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

**QR dinâmico (7)**
- Serviço separado em `/redirecionador` (Cloudflare Worker + D1), com `package.json` próprio. Publicado com autorização em 16/12/2026 (passos no `redirecionador/LEIAME.md`).
- Domínio: `qr.altora3d.com.br` (domínio comprado na Hostinger, DNS na Cloudflare). Ligado pelo `routes` com `custom_domain` no `wrangler.jsonc`; não criar registro DNS `qr` à mão. O endereço fica gravado nas peças: trocar exige reimprimir.
- Banco D1 na nuvem: id no `wrangler.jsonc` (não é segredo). O `wrangler d1 create` acrescenta sozinho uma entrada duplicada com `remote: true`; manter só a do binding `BANCO`.
- `GET /q/:codigo`: 302 com `no-store`; 404 se não existe; 410 com página "QR desativado" se desligado. Leituras: só código, dia (UTC) e total.
- A contagem da leitura roda em `ctx.waitUntil` e ignora falha: a placa abre o destino mesmo se o banco recusar a gravação (ex.: limite do dia).
- No app, o endereço padrão do serviço é `https://qr.altora3d.com.br`; `localhost:8787` só para testes, nunca para criar códigos de placas.
- Administração em `/api/codigos` (listar, criar, PATCH destino/nome/ativo, leituras por dia), com `Authorization: Bearer`. Token comparado por SHA-256 em tempo constante. Sem token configurado, tudo é recusado.
- Códigos: 7 caracteres de `23456789abcdefghjkmnpqrstuvwxyz` (sem 0, o, 1, l, i), sorteio sem viés com `crypto`, nova tentativa se repetir.
- CORS só para os endereços em `ORIGENS` (`wrangler.jsonc`, padrão `http://localhost:5173`).
- Token: no computador fica em `redirecionador/.dev.vars` (fora do Git); publicado, em `wrangler secret`. No aplicativo, o token fica só no `sessionStorage` (some ao fechar a aba); o endereço do serviço, no `localStorage`.
- Tela "QR dinâmico": cria, troca destino, liga/desliga, leituras de 30 dias e "Copiar link". O link curto é colado no tipo Link das outras telas (não há tipo de QR próprio).
- Testes do serviço no Node com `node:sqlite` imitando o D1 (`test/d1Falso.ts`). O `@cloudflare/vitest-pool-workers` não aceita Vitest 5 e foi descontinuado; o substituto não foi instalado.
- Vitest da raiz roda só `src/**`.

**Visual e telas (novo design "Petróleo", aprovado pelo usuário)**
- Cores em `src/index.css`, no `@theme`: petróleo `#0F4454` (marca), laranja `#FF5825` (ação), fundo claro. Substituiu o tema vinho.
- Branco sobre laranja tem contraste 3,15:1: só em letra de 19 px em negrito ou maior, como em `botao.principal`.
- `botao.principal` (laranja) é uma ação por tela; `botao.forte` (petróleo) é a ação que se repete.
- Fontes Atkinson Hyperlegible em `src/fontes/` (licença OFL), sem pacote. O relevo das peças continua em Roboto Bold.
- Menu lateral com Início, Produção, QR dinâmico e Ajustes. No editor fica só com ícones. No celular vai para baixo da tela e some no editor.
- Criar, Placas e Chaveiros viraram um editor só, em 3 passos: Conteúdo, Aparência, Imprimir (`TelaCriar.tsx`). Em Aparência, as escolhas prontas ficam em cima e todos os ajustes finos em "Todos os ajustes".
- Projetos virou Produção (quadro e lista). Configurações virou Ajustes, e o backup foi para lá.
- Palco com três vistas: "Em uso" (desenho ao lado de um celular na mesma escala), "Na impressora" (3D real) e "De cima". "Em uso" não existe para chaveiros.
- Sem conteúdo no QR, a prévia usa um QR de exemplo, e baixar fica bloqueado até preencher. Antes, a placa sem conteúdo podia ser baixada sem QR; agora é preciso desligar o QR.
- Impedem baixar: medida inválida, conteúdo do QR ou lista de nomes faltando e ícone com erro. QR pequeno e cores ruins só avisam.
- Ligar o NFC sobe a espessura da base até o mínimo para o chip.
- Rascunhos: o que muda e não foi guardado vai para o `localStorage` na hora (até 5, `rascunhos.ts`). Substituem a pergunta "Sair sem salvar?". Podem conter senha de Wi-Fi e chave Pix, só neste navegador, e não entram no backup.
- Apagar, descartar e mudar etapa têm "Desfazer" no lugar da confirmação. "Substituir tudo" no backup ainda confirma.
- Projeto ganhou campos opcionais: `cliente`, `prazo` (AAAA-MM-DD), `quantidade` e `venda`. Projetos e backups antigos continuam válidos; a versão do backup segue 1.
- Preço: material (peso × R$/kg) + outros custos + ganho em %. R$ 120/kg é só um valor de exemplo, trocado em Ajustes.
- `Semaforo.tsx` fica em "Medidas e peso"; as colunas precisam acompanhar `semaforo()` de `medidas.ts`.
- No celular, um dedo para os lados gira a peça e para cima ou para baixo rola a página.
- O jsdom não tem WebGL nem Worker: a geração na tela foi conferida no Chrome.
- Arquivos antigos sem uso (TelaPlacas, TelaChaveiros, TelaVazia, ConfirmarSaida, Etapas, Mesa, Plaquinha, SalvarProjeto) foram apagados. Protótipos do design ficam em `Claude outputs/`, fora do Git.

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
- `src/dados/dinamico.ts`: conexão e pedidos ao redirecionador. `src/telas/TelaDinamico.tsx`: tela do QR dinâmico.
- `redirecionador/src/index.ts`: handler do Worker (só `export default`). `regras.ts`: código e validação do destino. `schema.sql`: tabelas.
- `src/exportar/stl.ts`: STL binário. `src/exportar/tresmf.ts`: 3MF com fflate.
- `src/pecas/`: a peça vista pela interface. `modelos.ts` (modelos, tamanhos, formatos e cores prontas), `edicao.ts` (peça aberta no editor), `usePecaGerada.ts` (pede ao worker e prepara prévia, pesos e downloads), `exame.ts` (conferência), `contorno.ts` (contorno para os desenhos), `preco.ts`, `prazo.ts`.
- `src/dados/rascunhos.ts` e `useProjetos.ts`: rascunhos e lista de projetos que se atualiza sozinha.
- `src/componentes/`: `Menu`, `Palco`, `Previa3D`, `VistaCima`, `PecaSvg` (desenho de frente e em uso), `Miniatura`, `Recado` (avisos com Desfazer), `Formulario`, `CamposQR`, `CampoNumero`, `Leituras`, `Semaforo`.
- `src/telas/`: `TelaInicio`, `TelaCriar` (editor, com os passos em `editor/`), `TelaProjetos` (Produção), `TelaDinamico`, `TelaConfiguracoes` (Ajustes).
- Visual compartilhado: classes em `src/componentes/estilos.ts`, `Aviso.tsx` e `Situacao.tsx` (ícones de bom, atenção e ruim).

## Armadilhas já resolvidas

- manifold-3d 4: `Module()` seguido de `setup()`; no navegador, passar `locateFile` com a URL de `manifold-3d/manifold.wasm?url`.
- O manifold-3d só preenche contornos no sentido anti-horário. `texto.ts` inverte os contornos da fonte quando a área total sai negativa.
- O build avisa sobre `node:module` no manifold-3d. Esse trecho só roda no Node e não afeta o navegador.
- Testes de geometria rodam com `// @vitest-environment node` e leem a fonte do `node_modules`.
- O jsdom não tem WebGL: a prévia só é montada quando existe peça, e os testes da interface nunca chegam lá.
- `zipSync` do fflate devolve um tipo genérico demais para `Blob`; `tresmf.ts` converte o tipo com `as`.
- O build avisa que o JS principal passa de 500 kB, por causa do three. Para uso local isso não atrapalha.
- O worker atende três tipos de pedido (`plaquinha`, `editor` e `chaveiros`), com o mesmo esquema de número por pedido.
- O Worker só pode exportar o handler em `src/index.ts`; outras exportações derrubam o `wrangler dev` ("Incorrect type for map entry"). Há teste para isso.
- A instalação do `wrangler` é pesada (`workerd`); com internet lenta passou de 25 minutos.
- Sem `Worker` (jsdom ou navegador muito antigo), `cliente.ts` devolve erro com mensagem em vez de quebrar.
- Testes lentos sob carga: `pecas.test.ts` tem limite de 60 s e `TelaProjetos.test.tsx` espera até 5 s pelos elementos.
- O oxlint avisa `set-state-in-effect` nas telas com geração automática. É só aviso de estilo.
