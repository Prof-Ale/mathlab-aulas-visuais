# Relatorio de Homologacao Corretiva - PR #100 (Fase A)

**Repositorio:** `Prof-Ale/mathlab-aulas-visuais`
**PR:** `#100` (`feat/mrd-central` -> `main`, aberta e sem merge)
**Versao:** `1.11.0`

---

## 1. Escopo
Fechamento corretivo integral da PR #100 (Fase A), resolvendo os achados iniciais da revisao e os quatro achados remanescentes da auditoria independente:
- Achado A: Integridade completa do snapshot do Plano por Unidades (`js/core.js`, `js/app.js`).
- Achado B: Teste E2E especifico do Plano por Unidades em Chromium/Playwright (`tests/plano-unidades-browser.test.js`).
- Achado C: Contexto curricular explicito (ano, bimestre, versao curricular, objetivos, habilidades e cruzamento) no Plano por Unidades (`js/app.js`).
- Achado D: Persistencia assincrona confirmada no IndexedDB com rollback em falha (`js/mrd.js`, `js/app.js`).

## 2. Problemas Encontrados e Causas Raiz
1. `hashBlueprintContexto()` e `hashBlueprint()` cobriam subconjunto parcial dos metadados, sem `snapshotHash` nem congelamento completo dos 17 itens do snapshot.
2. Ausencia de suite E2E dedicada em Chromium para o ciclo completo e casos negativos do Plano por Unidades.
3. `planoMrdContexto()` consultava fixamente o 1o bimestre retornando `bimestre: null`.
4. `persistCurrentState()` disparava `idbBackend.set()` sem `await`, permitindo estado visual prematuro em caso de falha de gravacao.

## 3. Correcoes Implementadas
- **Snapshot do Plano por Unidades (`js/core.js`):** serializacao canonica `canonicalJsonPlano()`, `hashDeterministico64()` (`FNV-1a-64` explicitamente rotulado como sincrono nao criptografico), congelamento de 17 metadados em `snapshotAprovado` + `snapshotHash`, e verificacao de adulteracao e contexto em `estadoBlueprint()`.
- **Contexto Curricular (`js/app.js`):** seletores `#pl-curr-ano` e `#pl-curr-bim`, aviso explicito de contexto incompleto quando ausente, e uso consistente do mesmo contexto em pedido, importacao, conferencia, aprovacao, snapshot, unidade e rastreabilidade.
- **Persistencia Confirmada (`js/mrd.js`, `js/app.js`):** `persistCurrentState()`, `selectReference()`, `selectVolume()`, `removeSelection()`, `clearSelections()` e `confirmarVolumeObra()` convertidos para `async` com `await persistRecord()`, rollback atomico em memoria caso o IndexedDB falhe, e `localStorage` restrito a `mathlab.mrd.cache-meta/1`.
- **E2E Dedicado (`tests/plano-unidades-browser.test.js`, `package.json`):** cobertura integral em navegador real dos 29 passos e casos negativos obrigatorios.

## 4. Matriz de Verificacao (Fase A)

| Requisito | Arquivo | Implementacao | Teste | Evidencia | Resultado |
|---|---|---|---|---|---|
| Volumes MRD unificados | `js/mrd.js` | `classificarVolumeObra()`, `confirmarVolumeObra()` | `tests/mrd.test.js` | Deteccao e filtro consistentes | Aprovado |
| Persistencia IndexedDB confirmada + rollback | `js/mrd.js`, `js/app.js` | `persistCurrentState()` async + `cache-meta/1` | `tests/mrd.test.js` | Rollback em erro de transacao | Aprovado |
| Hash SHA-256 vs contingencia | `js/mrd.js`, `js/core.js` | `computeExportHashDetailed()`, `hashAlgorithm` | `tests/mrd.test.js` | Algoritmo explicitado sem simular SHA-256 | Aprovado |
| Snapshot completo Plano por Unidades | `js/core.js` | `approveBlueprint()`, `estadoBlueprint()` | `tests/planejamento.test.js` | 11 mutacoes + adulteracao bloqueadas | Aprovado |
| Contexto curricular explicito | `js/app.js` | `planoMrdContexto()`, `#pl-curr-ano`, `#pl-curr-bim` | `tests/plano-unidades-browser.test.js` | Sem inferencia de bimestre 1 | Aprovado |
| E2E Plano por Unidades | `tests/plano-unidades-browser.test.js` | Fluxo 29 passos + negativos | CI GitHub Actions | Playwright Chromium verde | Aprovado |
| Diario planejado vs utilizado | `js/app.js` | `referencias_mrd_planejadas` vs `referencias_mrd_utilizadas` | `tests/etapa1-mrd-browser.test.js` | Campo utilizado inicia vazio | Aprovado |
| Privacidade e fronteira | `js/mrd.js` | `validateExport()` endurecido | `tests/mrd.test.js` | Rejeita Drive, paths e PDF | Aprovado |

## 5. Arquivos Modificados na Fase A
- `js/mrd.js`, `js/core.js`, `js/app.js`
- `dist/mathlab-standalone.html`
- `package.json`
- `tests/mrd.test.js`, `tests/planejamento.test.js`, `tests/etapa1-mrd-browser.test.js`, `tests/plano-unidades-browser.test.js`
- `docs/evidencias-e2e-plano-por-unidades.md`, `docs/relatorio-homologacao-pr100.md`

## 6. Limitacoes Remanescentes e Parecer Final
- No ambiente Windows local, o Playwright nao esta instalado; os testes E2E de navegador sao executados integralmente no Chromium do GitHub Actions.
- As ressalvas complementares (aprovacao sem snapshot, E2E incondicional do Plano por Unidades, integridade curricular com objetivos/versao e IndexedDB real em navegador) foram incorporadas e documentadas em `docs/auditoria-complementar-pr100.md` e `docs/evidencias-complementares-pr100.md`.
- **Parecer da Fase A:** Concluida e pronta para nova auditoria independente antes da autorizacao da Fase B (Eixo 10). PR #100 mantida aberta e sem merge.
