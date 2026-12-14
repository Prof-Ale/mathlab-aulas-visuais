# Auditoria Corretiva da PR #100 - MathLab Aulas Visuais

**Repositorio:** `Prof-Ale/mathlab-aulas-visuais`
**PR avaliada:** `#100` (`feat/mrd-central` -> `main`)
**Commit base da auditoria:** `8b5dead`
**Versao do pacote:** `1.11.0` (`mathlab.material/2` versao `2.4`)

---

## 1. Escopo e Modulos Inspecionados

Foram inspecionados integralmente os seguintes modulos e artefatos antes de qualquer alteracao:

- `js/mrd.js` (servico global MRD, validador de fronteira, hash, volumes do 6o ano e persistencia)
- `js/planejamento.js` (cruzamento MRD x Curriculo 2027, rastreabilidade, aprovacao editorial e fila de producao)
- `js/core.js` (fluxo `Plano por unidades`: `buildBlueprintRequest`, `importBlueprint`, `approveBlueprint`, `buildUnitRequest`, `applyUnit`)
- `js/app.js` (telas `Biblioteca MRD`, `Planejar bimestre`, `Plano por unidades`, `Motion Lab`, `Criar`, `Apresentacao`, `Diario e Portfolio`)
- `tests/mrd.test.js`, `tests/planejamento.test.js`, `tests/motion-browser.test.js`, `tests/etapa1-mrd-browser.test.js`
- `.github/workflows/testes-completos.yml`, `.github/workflows/pages.yml`, `.github/workflows/gerar-livro.yml`
- Apontamentos do Codex na PR #100: comentario `4914696411` (`js/mrd.js:461`) e comentario `4914696421` (`js/app.js:2008`).

---

## 2. Diagnostico de Causa Raiz (Achados da Auditoria)

### Achado 1: Divergencia entre deteccao e filtro de volumes do 6o ano (`js/mrd.js`)
- **Causa raiz:** `detectarVolumes6Ano()` avalia pistas lexicais em `titulo`, `subtitulo`, `colecao` e `secoes[].titulo`, enquanto `listWorks({ volume })` chama `inferVolumeFromObra(o)`, que inspeciona apenas `titulo`, `subtitulo` e `colecao` com regex `\bvol(?:ume)?\.?\s*([1-4])\b`.
- **Efeito derivado:** Uma obra detectada como candidata a Volume 4 por possuir secao "Figuras geometricas espaciais" desaparece ao clicar no filtro de Volume 4; alem disso, nao ha distincao formal entre volume declarado nos metadados, volume inferido por conteudo, volume confirmado pelo professor, volume sem evidencia suficiente e volume ausente.

### Achado 2: Snapshot de aprovacao mutavel e fila acoplada ao contexto atual (`js/planejamento.js`, `js/app.js`)
- **Causa raiz:** `aprovarPlanoEditorial()` grava apenas `versaoAprovada` (o plano) e `hashAprovado = hashPlanoSimples(snap)`, sem congelar `ano`, `bimestre`, `versaoCurricular`, versao/hash/algoritmo da MRD, selecoes MRD, cruzamento curricular, classificacao epistemologica, rastreabilidade e configuracoes. Em `js/app.js`, `bimgerarfila` passa `x.cruzamentoMrd` e `x.mrdReferencias` recalculados no contexto atual, e `gerarFilaProducao()` aceita esses dados dinamicos em vez de ler exclusivamente um snapshot imutavel.
- **Efeito derivado:** Alterar ano, bimestre, versao curricular, export MRD, selecao MRD ou fontes apos a aprovacao nao invalida a aprovacao nem bloqueia a fila, podendo gerar pedidos com proveniencia de outro escopo.

### Achado 3: Duplicacao integral do catalogo em `localStorage` e precedencia ambigua (`js/mrd.js`)
- **Causa raiz:** `persistRecord()` e `persistSelectionsOnly()` gravam o objeto completo `snapshot` (incluindo `catalog` integral) tanto no IndexedDB quanto no `localStorage`. Na inicializacao sincrona, o servico carrega `localStorage` antes de `hydrate()`, sem controle explicito de versao de registro nem politica de precedencia entre cache minimo e armazenamento principal.
- **Efeito derivado:** Risco de estouro de cota em `localStorage` para catalogos maiores, divergencia silenciosa entre IndexedDB e `localStorage`, e possibilidade de restaurar cache obsoleto.

### Achado 4: Hash nao criptografico sem identificacao formal e serializacao nao canonica (`js/mrd.js`)
- **Causa raiz:** `computeExportHash()` serializa com `JSON.stringify(data)` (sensivel a ordem de chaves) e retorna `fnv-...` quando `crypto.subtle` nao esta disponivel, sem registrar o algoritmo junto ao status de forma estruturada e sem diferenciador visual explicito na UI entre hash criptografico SHA-256 e fingerprint FNV de contingencia.

### Achado 5: Fallback artificial de rastreabilidade (`js/planejamento.js`)
- **Causa raiz:** Em `gerarRastreabilidadePlano()`, o ramo `else` (linhas 562-573) atribui `refs[0]` (a primeira referencia MRD selecionada) a objetivos sem correspondencia no cruzamento.
- **Efeito derivado:** Atribui obra, volume, secao e paginas sem evidencia documental a um objetivo nao localizado.

### Achado 6: Plano por Unidades sem integracao real com `MathLabMRD.service` (`js/core.js`, `js/app.js`)
- **Causa raiz:** `vPlano()`, `copyplanreq`, `importplan`, `approveplan`, `copyunitreq` e `applyunit` nao consultam `MathLabMRD.service`, nao cruzam objetivos/unidades com a biblioteca importada, nao incorporam referencias ao pedido/validacao e nao geram snapshot nem fila rastreavel.

### Achado 7: Diario preenche referencias MRD selecionadas como se fossem utilizadas (`js/app.js`)
- **Causa raiz:** `vDiario()` preenche `#dr-mrd-refs` diretamente com as selecoes ativas da `Biblioteca MRD`, e `adddiario` grava esse valor em `referencias_mrd` sem distinguir referencias planejadas de referencias efetivamente utilizadas em aula.

### Achado 8: Fronteira de privacidade e saneamento de strings (`js/mrd.js`)
- **Causa raiz:** `validateExport()` verifica chaves proibidas conhecidas e padroes de URL/ID do Drive, mas precisa bloquear tambem caminhos locais/de rede (`C:\`, `/Users/`, `\\servidor\`), `file://`, URLs privadas adicionais, `data:application/pdf` e payloads de texto integral em valores aninhados, alem de garantir integracao limpa em exportacoes publicas.

---

## 3. Matriz de Requisitos, Implementacao, Evidencia e Situacao

| Requisito | Modulo(s) Alvo | Situacao na PR #100 (8b5dead) | Acao Corretiva Planejada |
|---|---|---|---|
| Volumes 6o ano unificados e com estado epistemico | `js/mrd.js`, `js/app.js` | Parcial (divergencia entre deteccao e filtro) | Unificar funcao `classificarVolumeObra()` e distinguir declarado/inferido/confirmado/insuficiente/ausente |
| Snapshot imutavel e invalidacao | `js/planejamento.js`, `js/app.js` | Insuficiente (sem snapshot completo; fila usa contexto atual) | Congelar snapshot completo com hash canonico; invalidar em qualquer alteracao material; bloquear fila divergente |
| Persistencia IndexedDB + cache minimo `localStorage` | `js/mrd.js`, `js/app.js` | Incorreto (duplica catalogo completo em `localStorage`) | IndexedDB para catalogo+selecoes; `localStorage` apenas metadados minimos; precedencia e erro visivel |
| Hash SHA-256 vs fingerprint contingencia | `js/mrd.js`, `js/app.js` | Parcial (nao usa serializacao canonica; nao diferencia na UI) | Serializacao canonica deterministica + `hashAlgorithm` + `isCryptographicHash` + exibicao clara na UI |
| Rastreabilidade sem fallback artificial | `js/planejamento.js` | Defeituoso (`refs[0]` usado como fallback) | Remover `refs[0]`; manter `obra/secao/paginas` nulos quando sem evidencia; 5 estados explicitos |
| Plano por Unidades integrado E2E | `js/core.js`, `js/app.js`, `js/planejamento.js` | Nao implementado | Integrar `MathLabMRD.service` em todo o ciclo (pedido, importacao, aprovacao com snapshot, unidades, fila, rastreabilidade) |
| Diario distinguindo planejado vs utilizado | `js/app.js` | Defeituoso (preenche selecao como utilizada) | Separar `referencias_mrd_planejadas` de `referencias_mrd_utilizadas` sem autopreencher uso |
| Fronteira de privacidade e XSS | `js/mrd.js`, `js/planejamento.js`, `js/app.js` | Parcial | Endurecer `validateExport()` contra caminhos internos, URLs privadas e PDFs; testar fronteiras |
