# Gerador de placas QR/NFC para impressão 3D

Aplicação pessoal, de um único usuário, que roda no navegador e gera STL e 3MF de plaquinhas, placas e chaveiros.

## Documentos
- `PLANO.md`: etapas e critérios de conclusão. É a fonte principal.
- `CONTEXTO.md`: estado atual e decisões; leia antes de começar e atualize ao fim de cada etapa.
- `docs/engenharia-reversa-qrcodeon.md`: só referência. Se divergir do plano, vale o plano. Ignore nela login, créditos, pagamentos e planos.

## Como trabalhar
- Responda em português do Brasil, com linguagem simples.
- Execute somente a etapa pedida. Não adiante as próximas.
- Apresente um plano curto e espere aprovação antes de alterar arquivos.
- Prefira a solução mais simples. Justifique qualquer biblioteca nova.
- Ao terminar, rode `npm test` e `npm run build` e diga o que não foi testado.
- Só o usuário confirma testes de impressão, fatiador e celular.
- Faça commit só quando o usuário pedir. Nunca publique sem autorização.

## Tecnologias
Vite, React, TypeScript estrito, Tailwind, qrcode, manifold-3d, three, fflate, dexie, vitest e jsqr.

## Organização
- `src/qr/`: conteúdo e matriz do QR, funções puras
- `src/geometria/`: peças 3D e Web Worker, sem React
- `src/exportar/`: STL e 3MF
- `src/dados/`: IndexedDB e backup
- `src/telas/` e `src/componentes/`: interface

## Regras da geometria
- Unidade sempre em milímetros. Z = 0 é a mesa.
- Malhas fechadas e com volume positivo.
- Cada cor é uma parte separada, alinhada às demais.
- Margem do QR: 4 módulos em todos os lados.
- Correção M; use H se algo cobrir o centro do QR.
- O QR nunca pode sair espelhado.
- Libere a memória dos objetos do manifold-3d com `delete()`.
- Valide as medidas antes de gerar.

## Interface
- Textos em português; aceite vírgula decimal.
- Deve funcionar em tela de celular.
- Mensagens de erro dizem o que houve e como corrigir.
- Marca, textos e visual originais.

## Segurança
- Nunca grave senhas, tokens ou chaves no código ou no Git.
- Dados de Pix e Wi-Fi ficam só no navegador, exceto se o usuário decidir o contrário.
