# 02 — Contrato mathlab.material/2, versão menor 2.2 (aditivo)

Segue as regras de `docs/CONTRATO_MATERIAL_2.md`: campo novo é sempre opcional; topo tolerante; blocos novos estritos; nunca corrigir em silêncio; revisão humana só do site/professor.

## Campos novos (todos opcionais)

| Campo | Onde | O que é |
|---|---|---|
| `contractVersion: "2.2"` | topo | Marca o uso dos campos abaixo. Ausente = 2.0/2.1. |
| `editorial` | topo | `{collectionId, volumeId, unitId, chapterId, destinatario: estudante\|professor\|ambos}` — IDs estáveis da coleção. |
| `curriculum` | topo | `{objetivoIds: [], bnccCodigos: [], ano, bimestre}` — vínculo curricular estruturado (não texto livre). |
| `blocks[].objetivoIds` | bloco | Objetivos que o bloco desenvolve. |
| `blocks[].dua` | bloco/atividade | Objeto DUA 3.0 (ver `docs/04-PEDAGOGICAL-ENGINE.md`). |
| `blocks[].nivel` | atividade | `1\|2\|3` com `criterioNivel` declarado. |
| `blocks[].clinicaErro` | bloco | `{erroObservado, hipoteseExplicativa, intervencaoMediadora, retomada}`. |
| `blocks[].atividadePratica` | bloco | `{objetivoMatematico, materiais, custoEstimado, alternativaEscola, procedimento, mediacaoDocente, registroObservacoes, sistematizacao}`. |
| `questions[].objetivoIds` | questão | Objetivo(s) avaliado(s) pela questão. |
| `questions[].mathlab` | questão/atividade | `{moduloId, objetivoId, unitId, evidenciaEsperada}` — integração por aprendizagem, não só por módulo. |
| `questions[].verificacao` | questão | `{modo: codigo\|conceitual\|humano, calculoId?, revisadoPor?, hash?}` — separa o que o código confere do que exige humano. |

## Regras

1. `curriculum.objetivoIds` e `bnccCodigos` só são válidos se existirem na base curricular versionada; código inexistente = bloqueante (`QualityEngine`).
2. `dua`, `clinicaErro` e `atividadePratica` são **estritos**: campo desconhecido dentro deles é erro (como `claims`/`calculations` no 2.1).
3. Nenhum campo novo pode declarar aprovação humana. `revisao` continua escrita só pelo site, com hash do conteúdo atual.
4. Material 2.0/2.1 sem esses campos continua válido; a auditoria da coleção apenas o marca como "sem rastreabilidade curricular" (pendência, não bloqueante fora do modo `--final` da coleção).
