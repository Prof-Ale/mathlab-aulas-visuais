# Fechamento Final e Homologacao - PR #100

**Repositorio:** `Prof-Ale/mathlab-aulas-visuais`
**Branch:** `feat/mrd-central`
**PR:** `#100` (aberta e sem merge; branch `main` preservada)
**Commit de referencia:** `c573c2fd6708334ef029a73b8ce1a14e98425d84`
**Commits de fechamento:** `774dfeb` e commit atual de autoverificacao adversarial

---

## 1. Problemas Encontrados na Revisao e Autoverificacao Adversarial
1. `approveBlueprint()`, `estadoBlueprint()`, `buildUnitRequest()` e `applyUnit()` anteriormente nao rejeitavam `ctxOpts`/`currentCtx` ausentes ou nulos como contexto incompleto.
2. `normalizarContextoBlueprint()` nao normalizava numericamente `ano` e `bimestre` (permitindo divergencia entre `'6'` e `6`) e `estadoBlueprint()` nao verificava `snap.planId === bp.id`, `snap.aprovadoPor === a.aprovadoPor` e `snap.data === a.data`.
3. `tests/mrd-indexeddb-browser.test.js` precisava distinguir formalmente as tres categorias de falha em IndexedDB real: excecao sincrona na chamada de `put()`, erro assincrono de operacao (`ConstraintError` via `add()` em chave existente) e abortamento efetivo da transacao (`tx.abort()` -> `onabort`/`onerror`), alem de verificar `localStorage` e operacao nova apos recuperacao.

## 2. Correcoes Implementadas e Arquivos Alterados
- `js/core.js`:
  - `validarContextoCurricularBlueprint(ctx)` exige objeto nao nulo, `contextoCompleto === true`, `ano` inteiro (1 a 12), `bimestre` inteiro (1 a 4), `versaoCurricular` nao vazia e `objetivos` nao vazios com `id` valido.
  - `normalizarContextoBlueprint(ctx)` normaliza `ano` e `bimestre` numericamente e `versaoCurricular` com `.trim()`.
  - `estadoBlueprint(bp, currentCtx)` exige snapshot valido, identidade (`snap.planId === bp.id`), autoria (`aprovadoPor`, `data`) e validacao completa de `currentCtx`; preserva planos legados sem aprovacao.
- `tests/plano.test.js` e `tests/planejamento.test.js`: cobertura positiva e negativa para contexto valido, omitido, nulo, `contextoCompleto` ausente/falso, ano/bimestre/versao/objetivos invalidos, alteracao de contexto, tentativa de gerar/aplicar unidade sem contexto e reutilizacao de snapshot de outro plano.
- `tests/mrd-indexeddb-browser.test.js`: testes em Chromium com IndexedDB nativo cobrindo as tres categorias de falha (excecao sincrona, erro assincrono `ConstraintError` e abortamento real `tx.abort()`), rollback, consistencia de `localStorage`, reload e nova operacao apos recuperacao.
- `dist/mathlab-standalone.html`: reconstruido e validado por `tests/standalone.test.js`.

## 3. Matriz de Requisitos e Criterios de Aceitacao

| Criterio | Arquivo(s) | Teste(s) | Situacao |
|---|---|---|---|
| Contratos publicos exigem contexto curricular completo | `js/core.js` | `tests/planejamento.test.js`, `tests/plano.test.js` | Atendido |
| Contexto ausente, nulo ou incompleto rejeitado | `js/core.js` | `tests/planejamento.test.js` | Atendido |
| Reutilizacao de snapshot de outro plano bloqueada | `js/core.js` | `tests/planejamento.test.js` | Atendido |
| Abortamento real de transacao IndexedDB (`onabort`/`onerror`) | `js/mrd.js`, `tests/mrd-indexeddb-browser.test.js` | `tests/mrd-indexeddb-browser.test.js` (Chromium) | Atendido |
| Erro assincrono de operacao (`ConstraintError`) | `tests/mrd-indexeddb-browser.test.js` | `tests/mrd-indexeddb-browser.test.js` (Chromium) | Atendido |
| Excecao sincrona de `put()` e cota | `tests/mrd-indexeddb-browser.test.js` | `tests/mrd-indexeddb-browser.test.js` (Chromium) | Atendido |
| Rollback, cache `localStorage`, reload e operacao pos-recuperacao | `js/mrd.js`, `js/app.js` | `tests/mrd-indexeddb-browser.test.js` (Chromium) | Atendido |
| Baseline preservada, 95 modulos e standalone consistente | `package.json`, `dist/mathlab-standalone.html` | `npm test` + `tools/verificar-catalogo.mjs` | Atendido |

## 4. Complemento Final (pos-`738e592`)
- **Identidade obrigatoria do snapshot (`js/core.js`):** `estadoBlueprint()` agora exige `typeof snap.planId === 'string' && snap.planId.trim().length > 0 && snap.planId === bp.id`, rejeitando `planId` ausente, nulo, vazio ou incompatível (`tests/planejamento.test.js`).
- **Isolamento do erro assincrono IndexedDB (`js/mrd.js`, `tests/mrd-indexeddb-browser.test.js`):** `idbBackend.set()` e `idbBackend.clear()` registram `req.onerror` em `reqError` e rejeitam mesmo se `ev.preventDefault()` impedir o abortamento da transacao (`tx.oncomplete`), garantindo que uma escrita malsucedida nunca seja reportada como persistida.

## 5. Limitacoes Remanescentes
- No ambiente Windows local, o pacote Playwright nao esta instalado; as suites de navegador sao executadas integralmente no Chromium do GitHub Actions.
