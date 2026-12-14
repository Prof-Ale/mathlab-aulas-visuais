# Auditoria Complementar de Homologacao - PR #100

**Repositorio:** `Prof-Ale/mathlab-aulas-visuais`
**Branch:** `feat/mrd-central`
**PR:** `#100` (aberta e sem merge)
**Baseline:** `6d58f4397beef74a88741f10f821fb2796bf6ac1` (641 testes)

---

## 1. Ressalvas Auditadas e Correcoes Realizadas

### 1.1 Aprovacao sem snapshot (`js/core.js`)
- **Achado:** `estadoBlueprint()` validava `snapshotAprovado` apenas quando presente, permitindo que um registro com `aprovacao.aprovado === true` e `snapshotAprovado` ausente ou nulo fosse tratado como aprovado.
- **Correcao:** `estadoBlueprint()` agora exige `snapshotAprovado` valido (`schema === 'mathlab.blueprint-snapshot/1'`, `plano`, `blueprintHash`, `snapshotHash`) e integridade verificada pelos hashes canonicos; planos legados sem aprovacao permanecem `aprovado: false` sem atribuicao artificial.

### 1.2 Fortalecimento do E2E (`tests/plano-unidades-browser.test.js`)
- **Achado:** A leitura da area de transferencia usava bloco condicional `if (reqPlanoText)` e `if (reqUnidadeText)`, e faltava comprovacao de que a unidade rejeitada fora de ordem mantinha `progress` e `material` intactos e de que o botao de download da rastreabilidade disparava o arquivo.
- **Correcao:** Substituida a leitura condicional por captura deterministica em Chromium via spy em `navigator.clipboard.writeText`, validando incondicionalmente os prompts integrais de plano e unidade, a preservacao do estado apos rejeicao de `u2` fora de ordem e o download real do JSON `mathlab.rastreabilidade-blueprint/1`.

### 1.3 Integridade curricular (`js/app.js`, `js/core.js`)
- **Achado:** `planoMrdContexto()` marcava `contextoCompleto` considerando apenas `ano` e `bimestre`, sem exigir `versaoCurricular` e `objetivos.length > 0`.
- **Correcao:** `planoMrdContexto()` passa a exigir `ano`, `bimestre`, `versaoCurricular` nao vazia e `objetivos.length > 0`, registrando `contextoMotivo`. `approveBlueprint()` e `estadoBlueprint()` recusam/invalidam quando `contextoCompleto === false`.

### 1.4 Persistencia IndexedDB real em navegador (`tests/mrd-indexeddb-browser.test.js`)
- **Achado:** Os cenarios de falha de abertura, erro de transacao e erro de cota do IndexedDB estavam cobertos em Node com backend simulado, sem suite dedicada no IndexedDB real do Chromium.
- **Correcao:** Criada a suite `tests/mrd-indexeddb-browser.test.js` (50a suite em `package.json`), executada no Chromium real para falha de abertura, erro de transacao, `QuotaExceededError`, rollback de selecao e confirmacao de volume, reload, migracao de registro legado v1 e cache minimo em `localStorage`.
