# Plano de desenvolvimento: gerador de placas QR/NFC para impressão 3D

**Uso:** pessoal, um único usuário
**Ferramenta:** Claude Code no VS Code
**Regra principal:** uma etapa por vez. Só avance quando o teste da etapa passar.

## 1. Escopo

| Entra agora | Fica de fora |
|---|---|
| Plaquinha com QR, 3MF e STL | Cadastro e login de usuários |
| Placas com texto, ícone e NFC | Planos, créditos e pagamento |
| Chaveiros | Página de vendas |
| Projetos salvos e etapas de produção | Subcontas, cupons e administração |
| QR dinâmico, na etapa 7 | Bio sites, kit de venda, marca própria |

O programa roda no seu computador, pelo navegador. Até a etapa 6 não precisa de servidor, domínio nem banco online.

## 2. Tecnologias

| Parte | Escolha |
|---|---|
| Aplicação | Vite + React + TypeScript |
| Visual | Tailwind CSS |
| QR | `qrcode` |
| Geometria | `manifold-3d` em Web Worker |
| Prévia 3D | `three` |
| Arquivo 3MF | XML próprio + `fflate` |
| Dados locais | IndexedDB com `dexie` |
| Testes | `vitest` + `jsqr` |

IndexedDB guarda os dados só naquele navegador. Por isso o plano inclui backup em arquivo.

## 3. Preparação

1. Instale Node.js (versão LTS), Git, VS Code e a extensão Claude Code.
2. Crie a pasta `gerador-qr-3d` e abra no VS Code.
3. Coloque nela:

```text
gerador-qr-3d/
├── CLAUDE.md
├── PLANO.md
└── docs/
    └── engenharia-reversa-qrcodeon.md
```

4. Comece uma conversa nova no Claude Code a cada etapa.

## 4. Visão das etapas

| Etapa | Resultado | Depende de |
|---|---|---|
| 0 | Projeto abrindo no navegador | nada |
| 1 | QR correto na tela | 0 |
| 2 | Plaquinha em STL | 1 |
| 3 | 3MF em duas cores e prévia 3D | 2 |
| **Marco** | **Primeira peça impressa e lida** | 3 |
| 4 | Editor de placas com NFC | marco |
| 5 | Projetos salvos e produção | 3 |
| 6 | Chaveiros | 4 |
| 7 | QR dinâmico (opcional) | 5 |

---

## Etapa 0: base do projeto

**Prompt:**
```text
Leia CLAUDE.md e PLANO.md. Execute somente a Etapa 0.
Mostre o plano antes de alterar arquivos e espere minha aprovação.

Crie o projeto Vite + React + TypeScript nesta pasta, preservando os
arquivos .md existentes. Configure Tailwind e Vitest. Faça um layout
simples em português com menu: Criar, Placas, Chaveiros, Projetos e
Configurações. As telas podem estar vazias. Inicie o Git.
```

**Pronto quando:**
- [x] `npm run dev` abre a página
- [x] `npm test` e `npm run build` passam

---

## Etapa 1: conteúdo do QR

**Prompt:**
```text
Leia CLAUDE.md e PLANO.md. Execute somente a Etapa 1.

Crie formulários para Link, WhatsApp, Instagram, Google (link de
avaliação), Pix e Wi-Fi. Cada tipo deve ter uma função pura que devolve
o texto do QR, separada da interface.
- Pix: BR Code com CRC16-CCITT (polinômio 0x1021, início 0xFFFF).
- Wi-Fi: escape de \ ; , : e aspas.
Mostre o QR na tela com margem de 4 módulos e correção M.
Escreva testes para cada tipo. Em um deles, desenhe o QR, leia com jsqr
e compare o texto lido com o original.
```

**Pronto quando:**
- [x] O celular lê os seis tipos direto da tela
- [x] O Wi-Fi conecta
- [x] O app do banco mostra nome e valor corretos no Pix (não precisa pagar)

---

## Etapa 2: plaquinha 3D em STL

**Prompt:**
```text
Leia CLAUDE.md e PLANO.md. Execute somente a Etapa 2.

Transforme a matriz do QR em peça 3D com manifold-3d em Web Worker.
Controles em mm:
- largura: padrão 40, de 15 a 200
- espessura da base: padrão 1, de 0,6 a 5
- relevo: padrão 0,6, de 0,2 a 3
- texto opcional embaixo do QR

Mostre o tamanho do módulo e o semáforo: verde >= 0,9 mm; amarelo de
0,7 a 0,9; vermelho < 0,7. O módulo é a largura dividida pelo total de
módulos, incluindo a margem. Trate módulos que só se tocam na diagonal
para a malha continuar fechada. Exporte STL binário.
Teste dimensões, volume positivo e malha fechada.
```

**Pronto quando:**
- [ ] O STL abre no fatiador sem aviso de erro
- [ ] As medidas no fatiador são iguais às da tela
- [ ] O QR não está espelhado

---

## Etapa 3: 3MF em duas cores e prévia

**Prompt:**
```text
Leia CLAUDE.md e PLANO.md. Execute somente a Etapa 3.

Exporte 3MF genérico em milímetros, com base e QR como partes separadas
e nomeadas, já alinhadas, para eu escolher um filamento para cada uma.
Adicione prévia 3D com three, girar e aproximar, e escolha das duas
cores. Avise se o contraste for baixo ou se o QR for mais claro que o
fundo. Mostre o peso estimado em PLA (1,24 g/cm3, peça maciça).
Teste a estrutura do ZIP e do XML.
```

**Pronto quando:**
- [ ] O 3MF abre com as duas partes no lugar
- [ ] Dá para escolher um filamento por parte

### MARCO: imprima antes de continuar

| Teste | Largura | Relevo |
|---|---:|---:|
| A | 30 mm | 0,6 mm |
| B | 40 mm | 0,6 mm |
| C | 50 mm | 0,8 mm |

Use PLA branco na base e preto no QR, sem brilho. Sem AMS, troque o filamento na altura em que a base termina.

Leia cada peça com dois celulares, a cerca de 15 cm, em luz forte e fraca. Anote o resultado e use a melhor medida como padrão.

---

## Etapa 4: editor de placas com NFC

**Prompt:**
```text
Leia CLAUDE.md e PLANO.md. Execute somente a Etapa 4.

Crie o editor de placas com:
- formatos retângulo com cantos arredondados, quadrado e círculo
- título, subtítulo, QR e ícone SVG enviado por mim
- posição e tamanho de cada elemento
- furo opcional e base de mesa opcional em peça separada
- até 4 cores, cada uma como parte separada no 3MF
- NFC opcional: cavidade interna para chip redondo, com diâmetro,
  espessura e folga ajustáveis (padrão 25 mm + 0,6 mm de folga no
  diâmetro)

No modo NFC, calcule e mostre a altura da pausa conforme a camada
(padrão 0,20 mm) e impeça cavidade que atravesse a peça.
Avise quando elementos se sobrepuserem, saírem da placa ou não couberem
na mesa da impressora definida em Configurações.
```

**Antes de fazer uma placa inteira,** imprima um disco pequeno só com a cavidade. Meça seu chip e ajuste a folga.

**Pronto quando:**
- [ ] O chip encaixa sem encostar no bico
- [ ] A pausa mostrada confere com a do fatiador
- [ ] O celular lê o chip através do plástico

Para gravar o chip, use um aplicativo de gravação NFC no celular.

---

## Etapa 5: projetos e produção

**Prompt:**
```text
Leia CLAUDE.md e PLANO.md. Execute somente a Etapa 5.

Salve projetos em IndexedDB com dexie: nome, tipo, configuração,
observação, data e etapa. Permita abrir, duplicar, editar, buscar e
apagar com confirmação.
Etapas: gerado, fila, imprimindo, impresso, montado e entregue.
Salve a configuração, não o arquivo 3D, e gere o 3MF de novo ao abrir.
Crie exportação e importação de backup em JSON, com número de versão e
validação. A importação não pode apagar dados sem confirmação.
```

**Pronto quando:**
- [ ] Os projetos continuam lá após fechar o navegador
- [ ] O backup restaura tudo em outro navegador

---

## Etapa 6: chaveiros

**Prompt:**
```text
Leia CLAUDE.md e PLANO.md. Execute somente a Etapa 6.

Crie o editor de chaveiros reaproveitando a geometria das placas.
Formas: círculo, retângulo arredondado e gota. Argola com furo de 4 a
6 mm. Texto, ícone SVG e QR opcional, com o mesmo semáforo. Permita
gerar várias unidades com nomes diferentes a partir de uma lista e
distribuí-las na mesa com espaçamento de 5 mm.
```

**Pronto quando:**
- [ ] Uma lista de 5 nomes gera 5 chaveiros sem sobreposição
- [ ] A argola resiste a um puxão firme

---

## Etapa 7: QR dinâmico (opcional)

Só faça se quiser **trocar o destino depois de imprimir**. É a única parte que precisa ficar online.

**Decida antes:**
- **Domínio próprio:** fica gravado na peça. Se você perder o domínio, todas as placas param.
- **Hospedagem:** sugiro Cloudflare Workers + D1, porque o serviço precisa responder a qualquer hora. Confira os limites gratuitos atuais.
- **Supabase gratuito:** evite aqui. Projetos gratuitos sem uso podem ser pausados, e as placas parariam junto.

**Prompt:**
```text
Leia CLAUDE.md e PLANO.md. Execute somente a Etapa 7.

Crie em /redirecionador um Cloudflare Worker com D1.
- GET /q/:codigo redireciona com 302 e Cache-Control: no-store.
- Código inexistente: 404. Código desligado: página de aviso.
- Conte leituras por dia, sem guardar IP.
- Rotas de administração protegidas por token guardado como segredo.
- Aceite somente destinos http e https.
- Códigos aleatórios de 7 caracteres, sem caracteres parecidos.
No aplicativo, crie a tela para cadastrar, trocar destino, desligar e
ver leituras. Peça o token ao usuário; nunca o coloque no código.
Teste localmente. Não publique sem minha autorização.
```

**Pronto quando:**
- [ ] A mesma placa abre o destino novo após a troca
- [ ] Sem o token, ninguém altera nada

---

## 5. Rotina em cada etapa

1. Abra uma conversa nova e cole o prompt da etapa.
2. Leia o plano que ele apresentar antes de aprovar.
3. Faça você mesmo os testes de "Pronto quando".
4. Se algo falhar, descreva o que fez, o que esperava e o que aconteceu.
5. Quando passar, peça:

```text
A etapa passou nos meus testes. Marque os itens no PLANO.md e faça o
commit com uma mensagem clara em português.
```

**Se ele se perder:**
```text
Pare. Não altere mais nada. Explique a causa provável do erro, o que já
mudou nesta etapa e a menor correção possível.
```

## 6. Se um dia for vender

A geometria, os editores e o QR dinâmico são reaproveitados. Entram então login, banco online, créditos e pagamento, descritos na especificação em `docs/`.
