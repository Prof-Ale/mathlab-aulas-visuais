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

## Resolvido em 18/12/2026

- `examples/material-2.2-exemplo.json` ganhou conteúdo curto nos três blocos e passa na auditoria do app, sem bloqueio.
- Content-Security-Policy por meta: `object-src 'none'; base-uri 'none'; form-action 'none'`. Uma política com `script-src 'self'` quebraria a paginação da apostila (script dentro de `srcdoc`) e o standalone (scripts embutidos), então não foi aplicada. O `index.html` não tem script nem estilo inline; o risco que sobra está nos HTMLs gerados.
- Travessão longo trocado no `index.html` e, no PR #123, nos textos de interface, nos pedidos para a IA e nos materiais gerados (`app`, `core`, escritor de livros, planejamento, prompt editorial, auditoria editorial e IsoLab). Teste em `tests/core.test.js` impede a volta.
- Achado retirado: eu havia apontado a falta de link "pular para o conteúdo", mas ele existe ("Ir para o conteúdo principal"). Minha checagem procurava só as palavras "pular" e "skip".

## Ainda aberto (nenhum bloqueia o uso)

- Travessão longo nos JSONs de dados e pilotos (`data/`), no catálogo gerado do MathLab e no texto oficial do Guia. São conteúdo de fonte, não texto escrito pelo app.
- Política CSP completa (`script-src`) depende de tirar os scripts de dentro dos HTMLs gerados.
- `tools/sincronizar-isolab.mjs --check` precisa de rede e não roda em ambiente fechado.

## Cobertura completada em 18/12/2026

- Flipbook do portfólio: 122 campos hostis, nenhuma execução ao virar as páginas.
- Escritor de Livros: projeto com 23 campos hostis carregado do navegador, 28 controles acionados, texto exibido como texto, sem execução e sem erro de página.
- Planejar bimestre: plano com 38 campos hostis colado na tela e conferido, exibido como texto, sem execução.
- Prototype pollution por `__proto__` e `constructor.prototype` em importação de material, escritor, plano e vídeo: nenhuma poluição.
- JSON de 40 MB importado em 59 ms, e aninhamento de 200 mil níveis rejeitado com mensagem clara, sem travar.

## Continua não verificado

- Contraste medido, leitor de tela real, `axe-core` e abertura do .pptx no PowerPoint.
- Apostila do estudante com seção docente em material real de grande porte e paginação em A4 impressa.
- Textos oficiais das 54 habilidades BNCC fora do banco verificado do repositório.
- Exportação em Markdown (`compileBookMarkdown`): repassa HTML cru por desenho, para o Pandoc do professor.

## Validação em uso real

- 16/12/2026: o professor leu o QR de um módulo MathLab em uma apostila gerada e confirmou que funcionou muito bem. Não foi dito se foi em tela ou impresso.
- Ainda sem validação em uso real: QR no slide e no PPTX, campo "Módulo do MathLab deste bloco" no Editor e a sugestão automática em uma unidade real.
