# 05 — EditorialEngine

Arquivo: `js/editorial-engine.js` · Schemas: `schema/blueprint-colecao.v1.schema.json`, `schema/unidade-editorial.v1.schema.json`

## Blueprint da coleção (deficiência 9)

Estrutura: coleção → 2 volumes → 7 segmentos escolares → unidades → capítulos. Cada capítulo declara: objetivos curriculares, conceitos estruturantes, pré-requisitos, progressão conceitual, retomadas planejadas, avaliações, integração MathLab e critério de conclusão.

`validateBlueprint` bloqueia: ID duplicado, objetivo citado fora da base curricular, pré-requisito de capítulo inexistente, ciclo de progressão, capítulo "concluído" com objetivo sem destino (via `CurriculumEngine.coverageReport`).

## Livro do Estudante + Guia do Professor pareados (deficiência 8)

`buildPairedBooks(unidade)` gera os dois produtos a partir da **mesma** `unitId`:

| Livro do Estudante | Guia do Professor |
|---|---|
| Problematização, desenvolvimento conceitual, exemplos, atividades, exercícios, avaliação, retomada | Intencionalidade pedagógica, mediação, intervenções, resoluções comentadas, erros previsíveis (Clínica do Erro), critérios/instrumentos, recomposição |

Regras: blocos com `destinatario: professor` nunca entram no livro do estudante (gabarito comentado incluso); os dois compartilham `unitId` e `versaoUnidade`; `checkSync(estudante, professor)` acusa divergência de versão ou capítulo presente num e ausente no outro. A exportação PDF/EPUB3/DOCX continua sendo do compilador atual (`js/livro.js` + ferramentas) — este motor entrega as duas listas de materiais pareadas e sincronizadas.

## API

`makeIds(...)`, `validateBlueprint(blueprint, curr)`, `buildPairedBooks(unidade)`, `checkSync(a, b)`, `chapterStatus(chapter, coverage)`.
