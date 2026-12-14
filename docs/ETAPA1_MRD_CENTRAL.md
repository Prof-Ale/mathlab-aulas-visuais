# Etapa 1: Servico Global MRD, Planejamento Integrado e Fundacao dos Fluxos Editoriais

## 1. Arquitetura do servico MRD

O modulo central `js/mrd.js` consolida a Biblioteca MRD como servico global da aplicacao (`MathLabMRD.service`), acessível pelos modulos autorizados:
- Biblioteca MRD (aba administrativa no grupo Organizar);
- Motion Lab;
- Planejar Bimestre;
- Plano por Unidades;
- Tela Criar;
- Apresentacao;
- Futuras avaliacoes e Diario/Portfolio.

Nao existe mais importacao independente no Motion Lab: todos os modulos consultam o mesmo estado global e as mesmas selecoes de obras, volumes e secoes.

## 2. Contrato de importacao

O servico aceita exclusivamente exportacoes no contrato `mathlab.biblioteca-export/1`, geradas pela MRD privada. O validador de fronteira (`validateExport`):
- exige o campo `schema` exato e a lista `obras`;
- bloqueia propriedades desconhecidas ou proibidas (`driveId`, `localizacaoDrive`, `observacoes`, `pdfBase64`, `textoIntegral`);
- rejeita URLs e identificadores do Google Drive;
- valida tipos de paginas, habilidades BNCC, topicos e limites documentais.

## 3. Persistencia local

Avaliacao tecnica entre `localStorage` e `IndexedDB`:
- `IndexedDB` (`mathlab_mrd_db`, store `mrd_store`) foi escolhido como armazenamento principal no navegador porque suporta exports maiores sem pressionar a cota de 5 MB do `localStorage`.
- `localStorage` (`mathlab.mrd.global.v1`) atua como cache sincrono de hidratacao inicial e fallback automatico em ambientes sem `IndexedDB`.
- Leituras e gravacoes sao protegidas por `try/catch`, com calculo de hash (`computeExportHash`) e verificacao de integridade (`verifyIntegrity`), evitando estados parcialmente gravados e mantendo toda a aplicacao funcional quando nenhuma biblioteca esta importada.
- O botao de limpeza (`clearLibrary`) remove integralmente os dados locais da MRD.

## 4. Politica de privacidade

A MRD privada permanece isolada. Nenhum dado real da biblioteca privada e gravado no repositorio publico, em fixtures, testes ou documentacao. Os metadados importados permanecem exclusivamente no navegador do professor, sem envio a servidores externos. As referencias expostas aos modulos publicos omitem identificadores internos do Drive e preservam `accessLevel: 'metadados'`.

## 5. Consumo pelos modulos

- **Biblioteca MRD:** importacao unica, exibicao de versao e hash, consulta de obras, filtro dos quatro volumes do 6o ano (sem criar volumes ausentes), selecao de obra, volume, secao ou multiplas secoes e limpeza local.
- **Motion Lab:** consulta as obras e secoes do servico global e injeta proveniencia em `meta.mrdReferences`.
- **Criar e Apresentacao:** exibem o estado da biblioteca compartilhada e preservam as referencias selecionadas.

## 6. Integracao com Planejar Bimestre

O planejador (`js/planejamento.js`) cruza os objetivos do `data/curriculo/curriculo-sp-2027-estrutura.json` com as secoes marcadas na MRD por meio de `cruzarObjetivosComMrd()`. O cruzamento verifica habilidades BNCC declaradas, radicais lexicais, familias semanticas e bimestre declarado pela obra. O relatorio evidencia objetivos encontrados em outro bimestre, secoes sem objetivo correspondente, objetivos sem secao, metadados ausentes e divergencias de sequencia (como o caso do 4o bimestre do 6o ano entre os volumes 2, 3 e 4).

## 7. Classificacao das evidencias

Toda relacao entre secao editorial e objetivo curricular recebe classificacao epistemologica explicita:
- `confirmada_por_evidencia`: habilidade BNCC declarada em comum e compatibilidade conceitual sem conflito de bimestre;
- `parcialmente_sustentada`: habilidade em comum com divergencia de bimestre/sequencia ou indicio textual sem codigo BNCC declarado;
- `divergente`: conflito explicito de bimestre ou sequencia;
- `inconclusivo`: ausencia de evidencia suficiente nos metadados.

Similaridade textual e tratada apenas como indicio. A funcao `buildPlanoRequest()` inclui as referencias com sua classificacao e proibe que vinculos inconclusivos sejam tratados como confirmados.

## 8. Portao editorial

O fluxo obrigatorio e: Curriculo + MRD, Planejamento, Conferencia do professor, Aprovacao, Fila de producao.
As funcoes `criarEstadoEditorialPlano()`, `aprovarPlanoEditorial()`, `devolverOuRejeitarPlano()` e `editarPlanoEditorial()` impedem a geracao da fila de producao enquanto o plano nao estiver explicitamente aprovado pelo professor responsavel.

## 9. Fila de producao

Apos a aprovacao, `gerarFilaProducao()` organiza os pedidos por unidade para os tipos:
- Apostila por unidade (`apostila_unidade`);
- Apresentacao por unidade (`apresentacao_unidade`);
- Slides (`slides`);
- Video curto (`video_curto`, quando o modulo esta disponivel).

Cada pedido preserva objetivos, aulas planejadas, referencias MRD, evidencias, estado de acompanhamento (`pendente`, `em_producao`, `concluido`, `revisao`) e associacao opcional aos satelites Motion Lab e IsoLab (somente vinculos aprovados).

## 10. Rastreabilidade

Cada aula vincula obra, volume, secao, paginas, objetivo curricular, habilidade BNCC, evidencia e classificacao epistemologica por meio de `gerarRastreabilidadePlano()`. O conjunto completo de fila e rastreabilidade pode ser exportado em JSON limpo (`mathlab.fila-producao/1` e `mathlab.rastreabilidade-plano/1`).

## 11. Escolha de estilo

A escolha visual da apostila (`Editorial Clean`, `Ludico / HQ` e `Caderno ilustrado`) passou a aparecer diretamente na tela **Criar** (`interiorStyle`), mantendo sincronizacao bidirecional com as abas **Revisar** (`setstyle`) sem duplicar configuracoes divergentes.

## 12. Estrutura inicial do Diario

A aba **Diario & Portfolio** iniciou a captura estruturada preparada para o Portfolio Docente 2027, permitindo iniciar um diario real em branco (`criarDiarioVazio()`) e registrar: data, turma, ano escolar, componente curricular, unidade ou planejamento relacionado, objetivos trabalhados, atividades realizadas, evidencias de aprendizagem, dificuldades observadas, intervencoes pedagogicas, encaminhamentos, observacoes reflexivas, materiais utilizados e referencias MRD relacionadas. Nenhum campo nao informado e preenchido automaticamente.

## 13. Limitacoes conhecidas

- A validacao em navegador via Playwright cobre o fluxo desktop headless; o uso em celular real e o modo PWA offline completo pertencem a etapas posteriores.
- A presenca dos quatro volumes do 6o ano depende do export gerado pela MRD privada do professor; este repositorio nao armazena nem cria volumes artificiais.
- Correspondencias lexicais sem codigo BNCC declarado permanecem pendentes de confirmacao docente.

## 14. Testes e evidencias

As suítes automatizadas cobrem `tests/mrd.test.js`, `tests/planejamento.test.js` e `tests/etapa1-mrd-browser.test.js`, utilizando exclusivamente fixtures sinteticas.
