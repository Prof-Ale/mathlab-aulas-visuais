# Evidencias E2E - Plano por Unidades Integrado com MRD e Snapshot Editorial

**Repositorio:** `Prof-Ale/mathlab-aulas-visuais`
**Branch:** `feat/mrd-central` (PR #100)
**Suite E2E dedicada:** `tests/plano-unidades-browser.test.js` (Chromium / Playwright no CI)

---

## 1. Fluxo Positivo Completo Verificado no Navegador

1. Abertura de `index.html` sem biblioteca MRD importada e exibicao explicita de contexto curricular incompleto em `Plano por unidades`.
2. Importacao da fixture sintetica `2026-12-14-v1` na aba `Biblioteca MRD` e persistencia confirmada no IndexedDB (sem duplicacao integral em `localStorage`).
3. Selecao da secao `Figuras geometricas espaciais` da obra `MRD-MAT-2099-0021`.
4. Selecao explicita de `#pl-curr-ano` (`6`) e `#pl-curr-bim` (`4`) em `Plano por unidades`, com carregamento dos objetivos do 4o bimestre, habilidades BNCC e cruzamento MRD.
5. Geracao de pedido de plano (`copyplanreq`) contendo `REFERENCIAS SELECIONADAS NA BIBLIOTECA MRD`.
6. Importacao de plano `mathlab.blueprint/1` com duas unidades (`u1`, `u2`), conferencia e aprovacao explicita por `Prof. Alessandro`.
7. Verificacao do `snapshotAprovado` congelado com metadados MRD, ano, bimestre, versao curricular, algoritmo e `snapshotHash`.
8. Geracao de pedido da unidade `u1` (`copyunitreq`) com referencias congeladas e aplicacao da resposta `mathlab.unit/1` (`applyunit`).
9. Exportacao da rastreabilidade `mathlab.rastreabilidade-blueprint/1` com `workId` e unidades preservadas.
10. Recarregamento completo da pagina (`page.reload()`) e confirmacao da persistencia.
11. Nova importacao MRD (`2026-12-14-v2`, paginas `10..18`), confirmacao de bloqueio/invalidacao automatica, nova aprovacao e aplicacao da unidade `u2` com a nova versao do snapshot.

## 2. Casos Negativos Verificados no Navegador

- Biblioteca MRD ausente e nenhuma referencia selecionada.
- Contexto curricular sem ano/bimestre informados (`Contexto curricular incompleto`).
- Resposta JSON invalida na importacao do plano.
- Unidade fora da sequencia (`u2` antes de `u1`).
- Alteracao de bimestre (`4 -> 3`) invalidando a aprovacao e bloqueando `applyunit`.
- Alteracao de versao e paginas da MRD invalidando o snapshot mesmo apos `page.reload()`.
- Adulteracao direta de `snapshotAprovado.ano` no estado persistido detectada como `Snapshot de aprovacao adulterado`.

## 3. Matriz de Rastreabilidade da Fase A

| Requisito | Arquivo | Implementacao | Teste | Evidencia | Resultado |
|---|---|---|---|---|---|
| Achado A: Snapshot completo e canonico | `js/core.js` | `hashDeterministico64`, `normalizarContextoBlueprint`, `approveBlueprint`, `estadoBlueprint` | `tests/planejamento.test.js` | 11 mutacoes materiais + adulteracao bloqueadas | Aprovado |
| Achado B: E2E dedicado Plano por Unidades | `tests/plano-unidades-browser.test.js` | Fluxo 29 passos + negativos em Chromium | `npm test` (CI) | `ok - Achado B` sem erros de console | Aprovado |
| Achado C: Contexto curricular explicito | `js/app.js` | `#pl-curr-ano`, `#pl-curr-bim`, `planoMrdContexto()` | `tests/plano-unidades-browser.test.js`, `tests/etapa1-mrd-browser.test.js` | Bloqueia inferencia automatica de bimestre 1 | Aprovado |
| Achado D: Persistencia confirmada async | `js/mrd.js`, `js/app.js` | `persistCurrentState`, rollback atomico e `await` na UI | `tests/mrd.test.js` | Falha em IndexedDB faz rollback e seta `persistenceError` | Aprovado |
