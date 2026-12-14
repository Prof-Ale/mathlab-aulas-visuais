# Frente B: Auditoria e Proposta Tecnica de Acesso a Biblioteca MRD, Motion Lab, IsoLab e Fichario Didatico MathLab

**Status:** Auditoria e proposta arquitetural (sem alteracao estrutural nos modulos do ecossistema nesta etapa)
**Escopo auditado:** `Prof-Ale/MathLab-Biblioteca-Referencias` (`v0.4.3`, commit `bca2446`) e `Prof-Ale/mathlab-aulas-visuais` (`feat/eixo-10-isolab-integracao`)
**Idioma:** Portugues do Brasil

---

## 1. Diagnostico da Barreira Atual de Acesso (Auditoria Real)

A inspecao direta dos repositorios e scripts em execucao comprovou a origem da barreira operacional enfrentada pelo professor:

1. **Ausencia de endpoint HTTP ou servico online da MRD:**
   - O repositorio `MathLab-Biblioteca-Referencias` (`package.json`, `private: true`) e privado e opera por CLI local (`npm run sync:live`, `npm run sync:check`, `npm run export:aulas-visuais`).
   - O arquivo consolidado `exports/aulas-visuais/mathlab-biblioteca-export.json` (`128391` bytes observados em disco, schema `mathlab.biblioteca-export/1`, protegido por `validarGateObrigatorioExportacao()` em `scripts/exportar-aulas-visuais/exportar.mjs`) e ignorado pelo `.gitignore` para evitar vazamento de acervo privado no GitHub.
   - O `mathlab-aulas-visuais` e uma aplicacao estatica em HTML/CSS/JS puro (executada via GitHub Pages ou `file://` no modo standalone).

2. **Causa do atrito de usabilidade:**
   - Hoje, para utilizar referencias da MRD no Aulas Visuais, o professor precisa saber em qual pasta local o JSON foi gerado, localiza-lo manualmente no explorador de arquivos e importa-lo manualmente, sem saber previamente se ha cache local valido, se o catalogo esta atualizado ou qual tipo de JSON cada tela espera (exportacao MRD vs projeto Motion Lab `0.1.0` vs material `mathlab.material/2`).

---

## 2. Arquitetura Proposta de Acesso a Biblioteca MRD em Tres Niveis

Para eliminar a busca manual de arquivos mantendo seguranca, offline-first e autonomia controlada:

### Nivel 1: Descoberta e Conexao Local Assistida (Zero Servidor Externo)
- **Memoria persistente do ultimo arquivo e handle local (File System Access API + IndexedDB):** quando o navegador suportar `showOpenFilePicker`, armazenar apenas a referencia de leitura autorizada pelo professor (sem copiar livros inteiros para o repositorio). Em navegadores sem suporte ou `file://`, manter fallback por seletor simples com historico de metadados e hash no IndexedDB.
- **Resumo imediato na tela inicial da MRD:** exibir quantidade de obras, secoes indexadas, data da ultima sincronizacao registrada no export e status de integridade antes de qualquer producao.

### Nivel 2: Ponte Local Opcional (Daemon Read-Only Localhost)
- **Servico local opcional em `127.0.0.1`:** comando especifico na MRD (ex.: `npm run serve:local-bridge`) expondo somente leitura de `mathlab-biblioteca-export.json` apos execucao bem-sucedida do `validarGateObrigatorioExportacao()`, com CORS restrito a origem autorizada e token efemero de sessao.
- **Degradacao graciosa:** quando o servico local nao estiver ativo, o Aulas Visuais continua 100% operacional via Nivel 1 (cache IndexedDB) ou importacao direta.

### Nivel 3: Empacotamento de Sessao e Modo Offline Completo (Standalone)
- **Snapshot de trabalho em cache local:** permitir trabalhar offline no GitHub Pages ou no standalone `dist/mathlab-standalone.html` usando a ultima copia validada em IndexedDB, preservando `obraId`, `secao`, `pagina` e `hash` sem nunca incorporar dados privados da MRD ao bundle versionado no GitHub.

---

## 3. Nove Estados Visuais Padronizados da MRD na Interface

Toda tela que consome a MRD deve apresentar exatamente um dos 9 estados explicitos (evitando indicadores ambiguos):

1. `nao_conectada`: nenhuma exportacao MRD carregada na sessao nem em cache IndexedDB.
2. `carregando_cache`: leitura em andamento do snapshot previamente salvo em IndexedDB.
3. `conectada_cache_offline`: MRD disponivel offline a partir do cache local validado (exibe data do snapshot e contagem de obras/secoes).
4. `conectada_ponte_local`: MRD conectada em tempo real a ponte local `127.0.0.1` com gate valido.
5. `importando_arquivo`: validacao de schema (`mathlab.biblioteca-export/1`) e integridade em andamento apos selecao manual.
6. `desatualizada_aviso`: snapshot carregado com idade superior ao limite configurado ou divergencia detectada na ponte local (nao bloqueia consulta, mas sinaliza recomendacao de resincronizar).
7. `erro_contrato`: arquivo selecionado nao corresponde ao schema esperado (ex.: professor selecionou um projeto Motion Lab `0.1.0` no lugar do export MRD).
8. `erro_armazenamento`: falha de leitura/escrita ou cota do IndexedDB (mantendo dados em memoria na sessao sem perda silenciosa e sem falso sucesso).
9. `bloqueada_gate`: ponte local recusou entrega porque o gate obrigatorio da MRD (`sync:check`) acusou pendencia ou indisponibilidade do Drive.

---

## 4. Motion Lab: Entrada Didatica em 8 Passos e Separacao de Contratos

### 4.1 Separacao Inequívoca de Contratos
- **Exportacao MRD (`mathlab.biblioteca-export/1`):** catalogo bibliografico e secoes de referencia.
- **Projeto Motion Lab (`0.1.0`):** cenas animadas, timeline, formulas, parametros visuais e metadados didaticos.
- **Material Aulas Visuais (`mathlab.material/2`, v2.4):** unidade didatica completa (slides, apostila, plano, card).
- A interface deve detectar o tipo de JSON na entrada e orientar o professor em linguagem pedagogica clara caso um arquivo seja solto no fluxo errado.

### 4.2 Fluxo Didatico em 8 Passos (Didactic-First)
1. **Escolha da intencao pedagogica:** conceito, demonstracao visual, erro comum ou fechamento.
2. **Vinculo curricular e MRD:** selecionar habilidade/objetivo e associar referencia MRD rastreavel (opcional, nunca inventada).
3. **Selecao de modelo visual ou cena base:** escolher animacao Motion Lab existente ou template matematico.
4. **Configuracao didatica antes dos parametros:** definir pergunta disparadora, legenda e ponto de pausa para mediacao em sala.
5. **Ajuste de parametros matematicos e escala:** validar coeficientes, dominio e proporcao visual 7:3.
6. **Pre-visualizacao sincronizada:** conferir passos da animacao com o texto de mediacao docente.
7. **Revisao de acessibilidade e contingencia:** confirmar card estatico de fallback para sala sem projetor/internet.
8. **Integracao ao material:** anexar ao rascunho (`mathlab.material/2`) preservando proveniencia MRD e assinatura Motion Lab `0.1.0`.

---

## 5. IsoLab: Experiencia Pedagogica Integrada (Pos-Eixo 10)

Com a base entregue na Frente A (60 cenas, 8 vinculos aprovados, carregamento sob demanda e 5 saidas):
- Manter o catalogo congelado (`0.12.1`) desacoplado da aprovacao curricular (`data/integracao/isolab-aprovacoes.js`).
- Evoluir os filtros para cruzar diretamente o plano da unidade atual (sugerindo cenas aprovadas para o bimestre sem aprovar automaticamente cenas novas).
- Preservar `conceitoChave`, `formulaPrincipal`, `totalPassos`, `erroComum`, `perguntaDisparadora` e `suporteDUA` como camada obrigatoria de mediacao antes da exportacao para slide, apostila, plano ou roteiro.

---

## 6. Arquitetura do Fichario Didatico MathLab (Orquestracao Sem Duplicacao)

O **Fichario Didatico MathLab** atuara como camada organizadora central sobre os modulos existentes, sem duplicar motores de renderizacao nem bancos paralelos:

1. **Principio da Fonte Unica:**
   - **MRD** continua sendo a unica fonte de referencias bibliograficas (`mathlab.biblioteca-export/1`).
   - **Motion Lab** continua sendo a unica fonte de animacoes vetoriais (`0.1.0`).
   - **IsoLab** continua sendo a unica fonte de simulacoes e cenas interativas (`0.12.1`).
   - **Aulas Visuais** continua sendo o editor e exportador canonico (`mathlab.material/2`, v2.4).

2. **Modelo de Dados do Fichario (Referencia por Ponteiros):**
   - Cada pasta/unidade do Fichario armazena apenas **ponteiros e metadados de organizacao** (`unidadeId`, `ano`, `bimestre`, `habilidades`, `planoId`, `materiaisIds[]`, `referenciasMrd[]`, `cenasIsoLab[]`, `animacoesMotion[]`, `diarioRegistros[]`, `statusEditorial`).
   - Nao ha copia duplicada do JSON completo da MRD ou do catalogo IsoLab dentro de cada ficha.

3. **Camadas do Fichario:**
   - **Indice Curricular:** agrupa materiais por Ano, Bimestre, Unidade e Habilidade SEDUC-SP/BNCC.
   - **Fila de Producao Editorial:** conecta planos aprovados (`snapshotAprovado` valido) aos materiais pendentes, em revisao e concluidos.
   - **Trilha de Evidencias e Diario:** vincula registros do Diario Docente e avaliacoes diretamente a unidade aplicada.
   - **Exportacao de Pacote Docente:** gera um manifesto unico da unidade referenciando HTML offline, PPTX, Markdown e apostila sem quebrar o funcionamento standalone.

---

## 7. Matriz de Compatibilidade de Contratos

| Contrato | Versao Atual | Papel no Ecossistema | Impacto da Proposta Frente B |
| :--- | :--- | :--- | :--- |
| `mathlab.material/2` | `2.4` (Ecossistema 2.4) | Formato canonico de aula/material | Preservado integralmente; Fichario apenas referencia IDs |
| `mathlab.biblioteca-export/1` | `1` (MRD `v0.4.3`) | Exportacao limpa sem `driveId` | Consumido em Nivel 1/2/3 com validacao de schema e 9 estados |
| Motion Lab JSON | `0.1.0` | Cenas e timelines animadas | Entrada guiada em 8 passos, separada do export MRD |
| Catalogo IsoLab | `0.12.1` | 60 cenas + 8 aprovacoes locais | Integrado por ponteiros de cena e passo |

---

## 8. Wireframes e Prototipo Textual de Interface

### 8.1 Painel Unificado da Biblioteca MRD
```text
+-----------------------------------------------------------------------+
| Biblioteca MRD | Estado: Conectada (Cache Offline Validado)           |
| Ultima sincronizacao: 14/12/2026 | 27 obras | 395 secoes              |
| [Atualizar da Pasta MRD]  [Conectar Ponte Local]  [Modo Avancado JSON]|
+-----------------------------------------------------------------------+
```

### 8.2 Entrada Didatica do Motion Lab (8 Passos)
```text
+-----------------------------------------------------------------------+
| Motion Lab | Planejamento Didatico                                    |
| 1. Disciplina [Matematica v]  2. Etapa [6o Ano EF v]                  |
| 3. Habilidade [EF06MA07 v]    4. Ficha Pedagogica + Ref. MRD          |
| 5. Recurso Visual  6. Parametros e Escala 7:3  7. Preview  8. Aplicar |
| [Avancado: Importar Projeto Motion Lab (.json)]                       |
+-----------------------------------------------------------------------+
```

### 8.3 Fichario Didatico MathLab
```text
+-----------------------------------------------------------------------+
| Fichario Didatico MathLab                                             |
| Disciplina -> Etapa -> Habilidade/Conteudo -> Ficha Pedagogica        |
|  - Objetivo, Conceitos, Formulas, Pre-requisitos, DUA, Erros Comuns   |
|  - Referencias MRD (ponteiros) | Cenas IsoLab | Animacoes Motion Lab  |
+-----------------------------------------------------------------------+
```

---

## 9. Plano de Implementacao Incremental

1. **Etapa B1 (MRD UX e 9 Estados):** implementar painel unico da MRD com os 9 estados visuais, deteccao automatica de tipo de JSON e Nivel 1 (File System Access API + IndexedDB preservando o mecanismo da PR #100).
2. **Etapa B2 (Ponte Local Opcional na MRD):** adicionar comando somente leitura em `127.0.0.1` na MRD (`v0.4.4`) subordinado a `validarGateObrigatorioExportacao()`.
3. **Etapa B3 (Motion Lab Didactic-First):** criar fluxo em 8 passos mantendo importacao manual de `.json` (`0.1.0`) na area avancada.
4. **Etapa B4 (Fichario Didatico MathLab):** adicionar camada de orquestracao por ponteiros conectando Planejamento, MRD, IsoLab, Motion Lab e Diario sem duplicar catalogos.

---

## 10. Plano de Testes e Homologacao da Frente B

1. **Testes de Contrato e Negativos:** rejeicao cruzada entre export MRD (`mathlab.biblioteca-export/1`), projeto Motion Lab (`0.1.0`) e material (`mathlab.material/2`); validacao dos 9 estados visuais da MRD; preservacao de rollback em IndexedDB.
2. **Testes E2E em Navegador (Chromium):** fluxo completo sem JSON manual (Nivel 1/2), navegacao do Fichario Didatico, entrada em 8 passos do Motion Lab e geracao de material com proveniencia MRD e escala 7:3 intactas.
3. **Criterio de Homologacao:** 100% da suite verde (`0` falhas, `0` ignorados no CI), zero `driveId` em exports e catalogo de modulos integro.
