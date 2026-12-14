# Relatorio de Homologacao Corretiva - PR #100

**Repositorio:** `Prof-Ale/mathlab-aulas-visuais`
**PR:** `#100` (`feat/mrd-central` -> `main`, aberta e sem merge)
**Versao:** `1.11.0`

---

## 1. Escopo
Revisao corretiva integral da PR #100 abrangendo o servico global da Biblioteca MRD (`js/mrd.js`), planejamento integrado e governanca editorial (`js/planejamento.js`), fluxo Plano por Unidades (`js/core.js`), interface e Diario (`js/app.js`), build standalone (`dist/mathlab-standalone.html`), testes unitarios, de privacidade, integracao e E2E em Chromium.

## 2. Problemas Encontrados
1. Divergencia entre `detectarVolumes6Ano()` e `listWorks({ volume })` para volumes do 6o ano.
2. Aprovacao editorial sem snapshot completo de contexto e fila consumindo dados mutaveis atuais (`cruzamentoMrd`, `mrdReferencias`).
3. Duplicacao integral do catalogo no `localStorage` junto ao IndexedDB e precedencia ambigua na hidratacao.
4. `computeExportHash()` sem serializacao canonica deterministica e sem diferenciacao explicita na UI entre SHA-256 e FNV-1a-64.
5. `gerarRastreabilidadePlano()` usando `refs[0]` como fallback para objetivos sem correspondencia.
6. `Plano por unidades` sem integracao funcional com `MathLabMRD.service`.
7. `Diario` preenchendo automaticamente referencias MRD selecionadas no campo de referencias utilizadas.
8. Fronteira de privacidade necessitando bloqueio explicito para caminhos internos de sistema de arquivos, URLs privadas e payloads PDF embutidos.

## 3. Causas Raiz
Detalhadas integralmente em [docs/auditoria-corretiva-pr100.md](auditoria-corretiva-pr100.md). Em sintese: separacao entre logica de deteccao e filtro em `js/mrd.js`; persistencia dupla do objeto `snapshot` completo; ausencia de congelamento do contexto na aprovacao editorial; fallback de comodidade em `gerarRastreabilidadePlano()`; e acoplamento pendente nos fluxos legados de `vPlano()` e `vDiario()`.

## 4. Correcoes Implementadas
- **Volumes MRD (`js/mrd.js`, `js/app.js`):** unificacao via `classificarVolumeObra()` com 5 estados (`confirmado_professor`, `declarado_metadados`, `inferido_conteudo`, `sem_evidencia_suficiente`, `ausente`), sinalizacao de conflitos e acao `confirmarVolumeObra()`.
- **Snapshot imutavel e invalidacao (`js/planejamento.js`, `js/app.js`):** congelamento profundo de `snapshotAprovado` (plano, hashes, ano, bimestre, versao curricular, versao/hash/algoritmo MRD, referencias, cruzamento, rastreabilidade, fontes e configuracoes), verificacao por `verificarValidadeSnapshotEditorial()`, invalidacao por alteracao de contexto e consumo exclusivo do snapshot em `gerarFilaProducao()`.
- **Persistencia (`js/mrd.js`):** catalogo completo e selecoes apenas no IndexedDB (quando disponivel); `localStorage` restrito a `mathlab.mrd.cache-meta/1` sem `catalog`; migracao automatica v1 -> v2; propagacao de erro `persistenceError` sem sucesso falso.
- **Hash e privacidade (`js/mrd.js`):** `canonicalStringify()`, `computeExportHashDetailed()` identificando `SHA-256` vs `FNV-1a-64 (contingencia nao criptografica)`, UI diferenciando algoritmo, e `validateExport()` endurecido contra caminhos internos, URLs privadas e PDFs.
- **Rastreabilidade (`js/planejamento.js`):** remocao integral do fallback `refs[0]`; `obra`, `volume`, `secao` e `paginas` mantidos `null` quando nao ha evidencia; inclusao de `ausencia_de_referencia` e `pendenciaConfirmacaoDocente`.
- **Plano por Unidades (`js/core.js`, `js/app.js`):** integracao completa com `MathLabMRD.service` em `buildBlueprintRequest()`, `approveBlueprint()` (com `snapshotAprovado`), `estadoBlueprint()` (invalidacao por contexto MRD), `buildUnitRequest()`, `applyUnit()` (`meta.mrdReferences`) e `exportarRastreabilidadeBlueprint()`.
- **Diario (`js/app.js`):** separacao explicita entre `referencias_mrd_planejadas` e `referencias_mrd_utilizadas` (campo vazio por padrao, confirmado somente por acao humana).

## 5. Arquivos Modificados
- `js/mrd.js`
- `js/planejamento.js`
- `js/core.js`
- `js/app.js`
- `dist/mathlab-standalone.html`
- `tests/mrd.test.js`
- `tests/planejamento.test.js`
- `tests/etapa1-mrd-browser.test.js`
- `docs/auditoria-corretiva-pr100.md`
- `docs/ETAPA1_MRD_CENTRAL.md`
- `docs/relatorio-homologacao-pr100.md`

## 6. Testes Executados
- Suite completa `npm test` (28 suites, cobrindo regressao, unitarios, integracao, privacidade, standalone e E2E Playwright em Chromium).
- Verificacao de catalogo `node tools/verificar-catalogo.mjs` (`95 modulos`).

## 7. Resultados e 8. Evidencias
Os resultados exatos da execucao local e dos runs do GitHub Actions apos o ultimo commit sao registrados no relatorio final de entrega da PR #100 e nos logs publicos do workflow `testes-completos`.

## 9. Limitacoes Remanescentes
- No ambiente Windows local, o pacote Playwright nao esta instalado, sendo os testes E2E de navegador executados integralmente no runner Ubuntu/Chromium do GitHub Actions.
- A utilizacao em producao com catalogo real depende da importacao manual pelo professor do arquivo privado `mathlab.biblioteca-export/1` no navegador.

## 10. Parecer Final
Correcoes tecnicas implementadas e verificadas na branch `feat/mrd-central` (PR #100 aberta, aguardando auditoria independente e autorizacao expressa para merge).
