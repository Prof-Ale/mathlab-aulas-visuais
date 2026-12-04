# 03 — CurriculumEngine

Arquivo: `js/curriculum-engine.js` · Schema: `schema/curriculo.v1.schema.json` · Dados: `data/curriculo/`

## Problema que resolve

Deficiências 1 e 2 da auditoria: currículo como texto livre e ausência de rastreabilidade entre currículo e exercício.

## Modelo de dados (resumo)

```json
{
  "curriculoId": "curr-sp-2027",
  "versao": "2027.1",
  "fonte": {"documento": "Currículo Paulista 2027", "url": "", "acessadoEm": ""},
  "objetivos": [{
    "id": "OBJ-001", "codigoOficial": "", "descricao": "", "ano": 6, "bimestre": 1,
    "paginaOrigem": null, "bnccCodigos": [], "preRequisitos": [], "verificado": false
  }],
  "habilidadesBncc": [{"codigo": "EF06MA01", "descricao": "", "verificado": false}]
}
```

Regra de honestidade: `verificado: true` só depois de conferido contra o documento oficial. Os arquivos em `data/curriculo/` são modelos com `verificado: false` — preencher os 69 objetivos é trabalho editorial, não do código.

## API

- `validateCurriculum(curr)` → achados (IDs duplicados, código ausente, pré-requisito inexistente, ciclo de pré-requisitos, habilidade BNCC citada sem existir).
- `indexObjectives(curr)` → `{porId, porBncc, porAnoBimestre}`.
- `coverageReport(curr, blueprint, materiais)` → por objetivo: capítulos que o desenvolvem, atividades, questões, evidências; lista `semDestino` (objetivos sem nenhum capítulo/atividade).
- `assertChapterCompletable(chapter, report)` → bloqueia "concluído" se houver objetivo do capítulo sem atividade/evidência.

## Critério de cobertura

Um objetivo está **coberto** quando tem ≥1 bloco didático + ≥1 atividade + ≥1 questão/evidência ligados por `objetivoIds`. Só bloco = "mencionado", não coberto.

## Correspondência de rótulos AE (crosswalk)

O Guia imprime, em algumas linhas das sequências de aulas, rótulos AE diferentes dos da tabela de síntese. O arquivo `data/curriculo/crosswalk-sequencias-2027.json` guarda essas linhas sem apagar o rótulo impresso: página, aula, rótulo original, AE do cadastro, estado (`CONFIRMED`, `INFERRED`, `PENDING_REVIEW`, `DISCREPANCY`, `REJECTED`), confiança e evidência. Origem e justificativas em `docs/10-CONFERENCIA-SEQUENCIAS-AE-2027.md`.

- `validateCrosswalk(curr, cw)` bloqueia campo obrigatório ausente, estado inválido, AE inexistente, rótulo mapeado que não confere com o localizador, bimestre incompatível e `CONFIRMED` sem `reviewedBy` e `reviewDate`. Linhas não confirmadas viram pendência (CRW05) e divergências normativas viram aviso (CRW06).
- `usoDeCorrespondencias(cw, objetivoIds)` devolve pendência (CRW20) quando um material usa AE ligada a linha não confirmada e aviso (CRW21) quando há divergência normativa aberta.
- A CLI aceita `--crosswalk data/curriculo/crosswalk-sequencias-2027.json`.
- O cadastro leva `versaoCurricular: "curriculo.sp.matematica.2027.v1.0"`, e o crosswalk deve repetir a mesma versão.

Em 03/12/2026 o professor confirmou quatro linhas (CW-001, CW-003, CW-004 e CW-005); a retomada da p. 82 (CW-002) segue pendente. Só o professor muda uma linha para `CONFIRMED`, preenchendo `reviewedBy` e `reviewDate`. Os códigos BNCC do cadastro seguem o texto literal da síntese; a divergência de EM13MAT309 e EM13MAT103 fica registrada, não corrigida.

## Registro curricular em CSV

`data/curriculo/REGISTRO_CURRICULAR_SP_MATEMATICA_2027_v1.0.csv` lista as 69 AEs (id, segmento, ordinal, status de cobertura no snapshot de 02/12/2026 e texto) para leitura e conferência humana. A fonte única é o JSON do cadastro. Para regenerar: `node tools/exportar-registro-csv.mjs`. Para conferir: `--check`, que também roda no `npm test`. Conferido em 03/12/2026 contra os dois volumes do Guia: os 69 textos aparecem nas fontes e os ordinais batem.

## Guia como documento vivo

O Guia do Currículo Priorizado muda. A versão curricular (`curriculo.sp.matematica.2027.v1.0`) é uma referência de trabalho, não uma verdade permanente. As regras:

1. **Versão da fonte.** `data/curriculo/fontes-curriculares.json` registra cada edição usada: data de atualização impressa no Guia (25/11/2026), hash SHA-256 do texto extraído e quem conferiu. Cada linha do crosswalk aponta para a sua edição (`fonteVersaoId`). Regras FON01 a FON05 e CRW13.
2. **Histórico.** Cada correspondência guarda `historico[]` com data, estado anterior e novo, responsável, justificativa e versão curricular. O último estado precisa bater com o atual (CRW15).
3. **Revisão por alteração.** `node tools/comparar-versoes-curriculo.mjs antigo.json novo.json` lista AEs adicionadas, removidas e alteradas. Com `--crosswalk` e `--saida`, gera o crosswalk da nova versão e aponta as correspondências afetadas.
4. **Validação explícita.** `migrarCrosswalk` nunca herda aprovação: toda `CONFIRMED` volta a `PENDING_REVIEW`, com `reviewedBy` vazio e a versão anterior registrada. Uma confirmação só vale para a versão em que foi dada (CRW14). AE que saiu do Guia vira `REJECTED`.
5. **Integridade.** Texto oficial, rótulo impresso e código BNCC da fonte nunca são reescritos pelo sistema.
6. **Reprodutibilidade.** O material leva `curriculum.versaoCurricular` (campo opcional do contrato 2.2) e o pedido à IA pede esse campo. Sem ele, pendência QC10. Versão diferente da vigente, aviso QC11.

Para criar uma nova versão: atualizar o cadastro com `versaoCurricular` nova, registrar a fonte, comparar, migrar o crosswalk e reconfirmar linha a linha.
