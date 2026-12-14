# Relatorio de Homologacao - Eixo 10 (Frente A): Integracao IsoLab ao MathLab Aulas Visuais

**Repositorio:** `Prof-Ale/mathlab-aulas-visuais`
**Branch de trabalho:** `feat/eixo-10-isolab-integracao`
**Base homologada:** PR #100 (`feat/mrd-central`, commit `f3a6f86e0350facdfc3da2d8621ca8012ad1553e`, mantida aberta sem merge)
**Commit inicial do Eixo 10:** `df6f639633e240c08226ea979a0a2e0a5237bc13`
**Idioma:** Portugues do Brasil

---

## 1. Objetivo e Escopo da Frente A

Concluir a integracao do catalogo IsoLab (`0.12.1`) ao MathLab Aulas Visuais na branch `feat/eixo-10-isolab-integracao`, preservando integralmente o contrato `mathlab.material/2` (Ecossistema 2.4), a separacao de responsabilidade entre catalogo congelado e aprovacao curricular versionada, a navegacao offline/standalone e a compatibilidade com MRD e Motion Lab.

---

## 2. Integridade do Catalogo e Vinculos Curriculares

1. **Catalogo IsoLab (`0.12.1`):**
   - Total de cenas preservado: **60 cenas** distintas (`22` de Matematica e `38` de Fisica).
   - Verificacao de integridade por `node tools/sincronizar-isolab.mjs --check`: 60/60 cenas com `conceitoChave`, `formulaPrincipal` e `totalPassos` validos; 5 cenas com `fallbackVisual`; SHA-256 `0eebec7ac95f74ead14f57c9189b0084c10f539c76abbc260912ffae0f260229`.
   - Cenas de Fisica preservadas integralmente sem rebaixamento nem descarte.

2. **Registro de Aprovacao Curricular (`data/integracao/isolab-aprovacoes.js`):**
   - Mantidas **8 associacoes curriculares aprovadas** com **8 chaves compostas distintas**.
   - A simples presenca de uma cena no catalogo nao gera aprovacao curricular automatica; a validacao permanece exclusivamente no registro versionado do Aulas Visuais.

3. **Contexto Editorial do Aulas Visuais:**
   - Preservacao de `erroComum`, `perguntaDisparadora` e `suporteDUA` no contexto editorial das cenas integradas.

---

## 3. Experiencia Integrada de Navegador Implementada (`js/app.js`)

Foram adicionados na interface principal (`Criar` -> aba `IsoLab (60 cenas)`):

- **Filtros combinados:** area/disciplina (`Todas`, `Matematica`, `Fisica`), escopo curricular (`Todas`, `Aprovadas no curriculo`), e busca textual por titulo, conceito-chave, formula ou identificador.
- **Carregamento sob demanda de poster e fallback:** nenhum poster e pre-carregado durante a renderizacao da lista ou selecao inicial (`img` nao e inserida antes da acao explicita do professor); o carregamento ocorre apenas quando solicitado via botao de poster/fallback (`isoloadposter`).
- **Navegacao por passos sem poluicao de historico:** seletor de passos (`isopasso`) com atualizacao do deep-link por `history.replaceState`, evitando entradas redundantes no historico do navegador.
- **Separacao explicita de revisao editorial:** controles independentes para revisao da Mediacao pedagogica, Plano SEDUC-SP e Roteiro de Video (`data-iso-check`), mantendo cada camada editorial rastreavel e sem autoaprovacao.
- **Cinco saidas padronizadas:** visualizacao e geracao via `M.isolab.saidas` para `card` (Card de Contingencia), `slide` (Slide HTML), `apostila` (Bloco de Apostila), `plano` (Plano SEDUC-SP) e `video` (Roteiro de Video).
- **Aplicacao no rascunho (`S.draft`):** acao `isoaplicar` injeta a cena selecionada no contrato `mathlab.material/2` preservando versao `2.4`, passo atual e contexto editorial.

---

## 4. Cobertura de Testes e Validacao

- **Suite unitaria IsoLab (`tests/isolab.test.js`):** 13/13 testes aprovados cobrindo schema, contagem (60 cenas, 22 Matematica, 38 Fisica), 8 vinculos aprovados, deep-link e geracao das 5 saidas.
- **Nova suite E2E em navegador (`tests/isolab-browser.test.js`):** registrada como a 51a suite em `package.json` e documentada no `README.md`, validando em Chromium:
  - carregamento das 60 cenas (`22 Matematica · 38 Fisica`) e dos 8 vinculos aprovados;
  - filtros por disciplina, aprovacao e busca;
  - ausencia de posters pre-carregados e carregamento sob demanda;
  - avanco de passo e atualizacao de deep-link;
  - marcacao explicita dos estados de revisao editorial;
  - geracao das 5 saidas (`card`, `slide`, `apostila`, `plano`, `video`);
  - aplicacao no rascunho `S.draft` em `mathlab.material/2`.
- **Standalone e Regressao:** rebuild obrigatorio de `dist/mathlab-standalone.html` via `npm.cmd run build` e execucao completa de `npm.cmd test`, `node tools/verificar-catalogo.mjs` e `node tools/sincronizar-isolab.mjs --check`, mantendo compatibilidade integral com MRD e Motion Lab.

---

## 5. Governanca e Restricoes Respeitadas

- Nenhuma alteracao realizada na branch `main`.
- PR #100 (`feat/mrd-central`) mantida aberta e inalterada no commit `f3a6f86e0350facdfc3da2d8621ca8012ad1553e`.
- Nenhuma modificacao estrutural de Frente B aplicada nos modulos do codigo.
