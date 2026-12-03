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
