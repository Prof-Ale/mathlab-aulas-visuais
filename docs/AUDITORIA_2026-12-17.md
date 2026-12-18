# Auditoria do MathLab Aulas Visuais, 17/12/2026

Base auditada: `main` no commit 8a097ba (PRs até o #117). Registro do que foi
verificado, do que foi corrigido e do que ficou aberto. Não é uma homologação:
nada aqui substitui a revisão do professor.

## Corrigido nesta rodada

| Achado | Prova | Correção |
| --- | --- | --- |
| P1. O sanitizador de SVG (regex) deixava executar script: `<scr<script></script>ipt>`, `<svg/onload=...>` e `<rect/onclick=...>`. | Chromium: 3 disparos em 4 tentativas, antes da correção; 0 depois. | PR #118: lista de permissão que reconstrói o SVG tag por tag. A auditoria também reprova SVG que a lista precisou alterar. 10 contornos e 1 figura legítima em `tests/core.test.js`. |
| P1. O sumário da apostila (docente e estudante, todos os estilos) era montado pelo script de paginação com `data-t` decodificado e `innerHTML`. Um título de bloco com `<img onerror=...>` virava elemento e executava. | Fuzz de 69 campos de texto: só `blocks[i].title` executou (10 de 10 blocos), no Chromium. | PR #120: função `E()` no script, aplicada ao sumário e à página de continuação. Teste no navegador novo (`tests/apostila-sumario-xss-browser.test.js`) que falha sem a correção. |
| P2. Texto com caracteres de controle (comum ao copiar de PDF) gerava PPTX com XML inválido, e o PowerPoint pediria reparo. | 11 dos 15 slides inválidos no teste. Não houve injeção de elemento: `<`, `&` e aspas já eram escapados. | `xesc` em `js/pptx.js` remove os caracteres proibidos em XML 1.0. Teste de regressão em `tests/pptx-capa-personagem.test.js`. |

## Verificado sem achado

- Fuzz de injeção: todos os campos de texto de um material receberam `<img onerror>`, `<svg onload>` e `</script><script>`, e cada saída foi aberta no Chromium. Sem execução, depois da correção do sumário, em `toHTML`, `toApostila` (docente, estudante e caderno), `toSlides`, capa limpa, pôster, portfólio (3 perfis) e `compileBook`.
- Importação pela interface de um export da MRD com 11 campos hostis (títulos, editoras, seções): nada executou e a tela não deu erro.

- Sem segredos, sem PDFs e sem dados da MRD no repositório. `tests/fixtures/mrd-export-v1.json` é o único arquivo de exportação, usado como fixture.
- `npm test` lista os 60 arquivos de teste que existem em `tests/`, e o README cita o número certo.
- Standalone commitado igual ao build. Catálogo de 95 módulos íntegro (`tools/verificar-catalogo.mjs`).
- Carga do standalone por `file://`: 0 erros de console, 0 requisições falhas, cerca de 1 s.
- Interface: 0 controles sem nome acessível, `lang="pt-BR"`, 1 `h1`, 1 `main`, 9 abas, sem rolagem horizontal em 390 e 768 px, nenhum alvo de toque abaixo de 32 px.
- Deploy do Pages roda build e testes antes de publicar.

## Aberto (nenhum bloqueia o uso)

- P2. `examples/material-2.2-exemplo.json` reprova na auditoria do próprio app (conteúdo praticamente vazio, 1 bloco de tipo antigo `erros_comuns`). Não é citado em testes nem em docs. Atualizar ou remover.
- P3. Não há Content-Security-Policy. Uma meta CSP é possível no Pages, mas exige tirar scripts e estilos inline. Avaliar com teste de navegador.
- P3. Não há link "pular para o conteúdo" no topo.
- P3. Travessão longo em textos visíveis da interface, por exemplo no título da página (`index.html`). Contrário ao estilo pedido pelo professor.
- P3. `tools/sincronizar-isolab.mjs --check` precisa de rede e não roda em ambiente fechado.

## Não verificado nesta rodada

- Os 22 pontos de `innerHTML` não foram lidos um a um. Foram cobertos por fuzz de comportamento (acima), que prova o que executa e não prova a ausência de outros caminhos. Os pontos de resultado de ortografia, revisão e validação do Motion Lab foram lidos e escapam o texto.
- Fuzz não cobriu o flipbook do portfólio, o módulo de escrita de livros, o Planejar bimestre com plano hostil e a exportação em Markdown (`compileBookMarkdown` repassa HTML cru por desenho, para o Pandoc do professor).
- Importação de JSON enorme ou malformado em todas as abas, e prototype pollution por chaves do JSON.
- Contraste de cores medido, leitor de tela real e `axe-core`.
- Apostila do estudante com seção docente em material real de grande porte, paginação em A4 e PPTX aberto no PowerPoint.
- Textos oficiais das 54 habilidades BNCC fora do banco verificado do repositório.

## Validação em uso real

- 16/12/2026: o professor leu o QR de um módulo MathLab em uma apostila gerada e confirmou que funcionou muito bem. Não foi dito se foi em tela ou impresso.
- Ainda sem validação em uso real: QR no slide e no PPTX, campo "Módulo do MathLab deste bloco" no Editor e a sugestão automática em uma unidade real.
