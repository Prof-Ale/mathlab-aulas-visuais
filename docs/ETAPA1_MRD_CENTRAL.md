# Etapa 1 - Servico Global MRD, Planejamento Integrado e Fundacao dos Fluxos Editoriais

**Repositorio:** `Prof-Ale/mathlab-aulas-visuais`
**Versao:** `1.11.0`
**Contrato principal preservado:** `mathlab.material/2` (versao `2.4`)

---

## 1. Servico Global MRD (`js/mrd.js`)

O modulo `MathLabMRD.service` centraliza a importacao unica do arquivo privado no contrato `mathlab.biblioteca-export/1`, mantendo os dados exclusivamente no navegador do professor.

### Persistencia (IndexedDB principal + cache minimo em `localStorage`)
- **IndexedDB (`mathlab_mrd_db` / `mrd_store`):** armazena o catalogo completo, selecoes ativas, confirmacoes de volume do professor, versao do registro (`RECORD_VERSION = 2`), hash e algoritmo de integridade.
- **`localStorage` (`mathlab.mrd.global.v1`):** quando o IndexedDB esta ativo, armazena apenas metadados minimos (`mathlab.mrd.cache-meta/1`: versao, hash, algoritmo, data de importacao, contagens e selecoes), nunca duplicando o catalogo integral.
- **Precedencia e falhas:** o IndexedDB tem precedencia sobre o cache minimo; falhas de abertura, transacao ou cota no IndexedDB interrompem a importacao com erro explicito (`persistenceError`), sem declarar sucesso falso. Registros legados v1 em `localStorage` sao migrados automaticamente para o IndexedDB durante `hydrate()`.

### Hash e Integridade
- A serializacao canonica (`canonicalStringify`) ordena deterministicamente as chaves de objetos preservando a ordem dos arrays.
- `computeExportHashDetailed()` diferencia formalmente `SHA-256` (WebCrypto / `node:crypto`, `isCryptographic: true`) do fingerprint de contingencia `FNV-1a-64` (`isCryptographic: false`, exibido com alerta de ausencia de garantia criptografica).
- `verifyIntegrity()` confere divergencia de hash, divergencia de algoritmo, hash ausente ou catalogo corrompido.

### Classificacao e Filtro Unificados de Volumes (6o ano)
- `classificarVolumeObra()` e utilizada tanto por `detectarVolumes6Ano()` quanto por `listWorks({ volume })`.
- Estados explicitos: `confirmado_professor`, `declarado_metadados`, `inferido_conteudo`, `sem_evidencia_suficiente` e `ausente`.
- Conflitos entre metadados bibliograficos e conteudo das secoes sao sinalizados ao professor, que pode confirmar ou limpar a classificacao via `confirmarVolumeObra()`.

### Fronteira de Privacidade
- `validateExport()` rejeita chaves proibidas, identificadores ou URLs do Google Drive, caminhos internos de sistema de arquivos (`C:\`, `/Users/`, `/home/`, `\\servidor\`, `file:///`) e payloads PDF/base64 ou texto integral.

---

## 2. Planejamento Integrado, Snapshot Imutavel e Rastreabilidade (`js/planejamento.js`)

- **Cruzamento MRD x Curriculo 2027:** `cruzarObjetivosComMrd()` classifica cada correspondencia em `documental_por_codigo_declarado` (codigo BNCC declarado em comum; nao e validacao pedagogica nem homologacao docente; `confirmada_por_evidencia` e apenas alias legado de leitura), `parcialmente_sustentada`, `divergente`, `inconclusivo` ou `ausencia_de_referencia`. Conflito BNCC, divergencia de sequencia e bimestre ausente/nao verificavel mantem pendencia docente, e todas as ressalvas viajam estruturadas no pedido a IA.
- **Rastreabilidade sem atribuicao artificial:** `gerarRastreabilidadePlano()` nao utiliza fallback para referencias selecionadas sem evidencia. Quando nao ha correspondencia sustentada, `obra`, `volume`, `secao` e `paginas` permanecem `null`, com `pendenciaConfirmacaoDocente: true`.
- **Snapshot imutavel e invalidacao:** `aprovarPlanoEditorial()` congela `snapshotAprovado` com plano, `hashPlano`, `contextHash`, `snapshotHash`, ano, bimestre, versao curricular, versao/hash/algoritmo MRD, referencias selecionadas, cruzamento, rastreabilidade, fontes e configuracoes.
- **Portao editorial e fila:** `verificarValidadeSnapshotEditorial()` detecta adulteracao de hash ou alteracao de contexto (ano, bimestre, objetivos, curriculo, MRD ou fontes) e invalida a aprovacao. `gerarFilaProducao()` consome exclusivamente `snapshotAprovado` e bloqueia geracao quando invalido ou desatualizado.

---

## 3. Modulos Integrados (`js/core.js`, `js/app.js`)

- **Biblioteca MRD (`Organizar -> Biblioteca MRD`):** importacao unica, verificacao de integridade com algoritmo explicito, filtro unificado por volume, confirmacao docente de volume e selecao granular de obras e secoes.
- **Planejar Bimestre (`Criar -> Planejar bimestre`):** cruzamento curricular, conferencia, aprovacao com snapshot imutavel, invalidacao automatica em alteracoes de contexto e fila por unidade.
- **Plano por Unidades (`Criar -> Plano por unidades`):** consulta `MathLabMRD.service`, incorpora referencias MRD em `buildBlueprintRequest()`, congela `snapshotAprovado` em `approveBlueprint()`, invalida unidades quando o contexto MRD muda e preserva `meta.mrdReferences` no material montado e na exportacao `mathlab.rastreabilidade-blueprint/1`.
- **Motion Lab, Criar e Apresentacao:** consomem o servico global MRD sem importacao independente; `Criar` oferece escolha persistida de estilo editorial (`interiorStyle`: `editorial`, `ludico`, `caderno`).
- **Diario de Aula e Portfolio (`Organizar -> Diario & Portfolio`):** separa `referencias_mrd_planejadas` (somente leitura do contexto) de `referencias_mrd_utilizadas` (campo vazio por padrao, preenchido ou confirmado apenas por acao explicita do professor).

---

## 4. Fluxo de atualização do export da Biblioteca MRD: validado em uso real (15/12/2026)

Fluxo entregue nas PRs 104 (Aulas Visuais) e 5 (MRD) e confirmado pelo professor em uso real em 15/12/2026, no computador dele, com o Drive real:

1. **Gerar:** duplo clique em `Gerar-Export-MathLab.cmd`, na pasta `MathLab-Biblioteca-Referencias`. O arquivo roda `npm run export:aulas-visuais`, com o portão do Drive, e grava `exports/aulas-visuais/mathlab-biblioteca-export.json`. Se o portão acusar pendência, o arquivo não é gerado e a janela mostra o motivo.
2. **Atualizar:** em `Biblioteca MRD`, usar "Atualizar biblioteca agora" (arquivo conectado) ou escolher o arquivo de novo. O painel indica "Atualização disponível" quando o arquivo mudou.
3. **Conferir:** as seleções de seções são mantidas quando a obra e a seção continuam com o mesmo nome. Seção renomeada na MRD sai da seleção.

**O que a evidência cobre.** O teste do professor confirma que o fluxo funciona de ponta a ponta no ambiente real. Os testes automatizados cobrem o conteúdo do `.cmd` (chama o script protegido, trata erro, ASCII e CRLF), a seleção dos volumes oficiais do 6º ano e a atualização do vínculo com o arquivo. A execução do `.cmd` em Windows não é reproduzida pelo CI, que roda em Linux.

**Limites.** O MathLab não lê o Drive nem o repositório da MRD e não executa o exportador (site estático, sem servidor). O caminho `C:\Users\PC\ADA-WORKSPACE\...` está no `package.json` da MRD e precisa ser ajustado lá se o computador mudar. O arquivo exportado é de uso privado e não vai para o GitHub.
