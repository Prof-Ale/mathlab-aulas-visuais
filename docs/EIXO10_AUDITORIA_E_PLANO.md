# Eixo 10 — Auditoria inicial e plano de fechamento

**Branch:** `feat/eixo-10-isolab-integracao`  
**Base:** `f3a6f86e0350facdfc3da2d8621ca8012ad1553e` (head homologado da PR #100)  
**Contrato:** `mathlab.material/2`, versão menor `2.4`  
**Catálogo IsoLab verificado:** `0.12.1`

## 1. Integridade da fonte IsoLab

Consulta direta ao repositório público `Prof-Ale/mathlab-isolab`, branch `main`, arquivo `catalogo.json`:

- 60 cenas declaradas e 60 registros efetivos.
- 60 IDs distintos.
- 60/60 cenas com `conceitoChave`, `formulaPrincipal` e `totalPassos` válido.
- Distribuição: 22 cenas de Matemática e 38 de Física.
- 5 cenas com `fallbackVisual` declarado no catálogo.
- Catálogo versão `0.12.1`; manifesto SHA-256 declarado: `0eebec7ac95f74ead14f57c9189b0084c10f539c76abbc260912ffae0f260229`.

Consulta ao registro da nave-mãe `data/integracao/isolab-aprovacoes.js`:

- 8 associações curriculares aprovadas.
- 8 chaves compostas distintas `ano|bimestre|objetivoId`.
- O catálogo IsoLab não é fonte de aprovação curricular. A decisão continua pertencendo ao registro versionado do Aulas Visuais.

## 2. Estado já implementado na base

A inspeção de `js/isolab.js`, `js/core.js`, `data/integracao/isolab-catalogo.js`, `data/integracao/isolab-aprovacoes.js`, `tools/sincronizar-isolab.mjs`, `index.html` e `tests/isolab.test.js` confirmou:

- Catálogo congelado gerado em build, sem fetch de catálogo em runtime.
- Normalização de `ecossistema` com whitelist e preservação no contrato 2.4.
- Interseção dos vínculos declarados no material com o registro de aprovações.
- Cinco saídas existentes: slide HTML, apostila A4 com QR SVG, plano SEDUC-SP em Markdown, roteiro JSON de vídeo e card de contingência offline.
- Fallback SVG sanitizado e injetado sob demanda pela API de exportação.
- Física navegável, mas explicitamente fora do escopo da matriz curricular de Matemática.
- Testes existentes para 60 cenas, 8 vínculos indiretos por registro, round-trip, QR determinístico, contingência offline e saídas.

## 3. Lacunas confirmadas para o Eixo 10

A ata `docs/integracao-isolab/APROVACAO_PILOTO_FASE_1.md`, seção 8, registra como pendências:

1. Navegação visual das 60 cenas dentro do aplicativo.
2. Carregamento de poster sob demanda na interface, sem incorporar imagens ao bundle inicial.
3. Revisão editorial explícita da mediação, do plano e do roteiro de vídeo.

A inspeção de `js/app.js` confirmou que o módulo IsoLab já participa da geração da fila por meio dos vínculos aprovados, mas não há interface de navegação das cenas. A existência das funções de exportação em `js/isolab.js` não comprova, por si só, a experiência integrada de seleção, revisão e exportação.

## 4. Plano técnico de execução

- Criar uma interface de exploração das 60 cenas, agrupada por área e assunto, com busca, filtro e estado acessível.
- Preservar a distinção entre Matemática e Física; não ocultar nem rebaixar as 38 cenas de Física.
- Carregar poster/fallback apenas após ação explícita ou quando a cena selecionada exigir prévia; validar caminho e tipo antes de renderizar.
- Oferecer seleção de cena e passo com deep-link correto e histórico de navegação sem entradas redundantes.
- Permitir revisão docente explícita dos campos `erroComum`, `perguntaDisparadora` e `suporteDUA`, sem converter sugestões do catálogo em conteúdo aprovado automaticamente.
- Separar status de revisão da mediação, do plano SEDUC-SP e do roteiro de vídeo; material sem revisão permanece identificado como rascunho.
- Preservar o contrato 2.4 e testar round-trip `import → normalize → export`, incluindo `ecossistema` e `questions[].mathlab`.
- Revalidar as saídas slide, apostila, plano, vídeo e card, QR/deep-links, modo offline, standalone e regressão MRD/Motion.
- Registrar evidências reproduzíveis e atualizar a documentação. Não alterar os 60 módulos do IsoLab nem a branch `main`.

## 5. Critérios de homologação do Eixo 10

- 60/60 cenas visíveis e navegáveis; 8/8 associações aprovadas preservadas.
- Nenhuma aprovação curricular inventada e nenhuma mediação de rascunho promovida sem ação humana explícita.
- Poster não carregado em massa no bundle; fallback sob demanda e sanitizado.
- Navegação por cena e passo compatível com voltar/avançar.
- Cinco saídas consistentes com a mesma unidade e com o contrato 2.4.
- Round-trip sem perda; standalone offline sem requisições externas.
- Suítes MRD, Motion, IsoLab e integração aprovadas, com falhas e skips discriminados.
- Evidências e limites documentados antes de qualquer merge.

## 6. Limite de escopo e sequência de integração

Esta branch parte do head homologado da PR #100 para que as alterações do Eixo 10 sejam testadas sobre a correção MRD já auditada. A branch `main` permanece intocada. Ao final, os commits do Eixo 10 serão incorporados à branch `feat/mrd-central` por avanço fast-forward controlado, mantendo a PR #100 como veículo único de integração à `main`. O merge da PR #100 só ocorrerá depois da homologação integral do Eixo 10 e da verificação final do head e dos checks.
