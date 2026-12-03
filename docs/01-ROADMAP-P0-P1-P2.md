# 01 — Roadmap P0 / P1 / P2

Ordem alinhada ao plano técnico da auditoria. Cada item tem critério de pronto verificável.

## P0 — Fundação da coleção

1. **Base curricular oficial estruturada** — `data/curriculo/*.json` + `schema/curriculo.v1.schema.json`.
   Pronto quando: os 69 objetivos têm código, descrição, ano/série, bimestre e página de origem; `CurriculumEngine.validateCurriculum` sem bloqueantes.
2. **Rastreabilidade objetivo→atividade** — `js/traceability.js`.
   Pronto quando: toda atividade do piloto aponta para ≥1 objetivo e ≥1 habilidade BNCC validada.
3. **IDs estáveis** coleção/volume/unidade/capítulo — `EditorialEngine.makeIds` / `validateBlueprint`.
   Pronto quando: blueprint sem ID duplicado e sem capítulo órfão.
4. **Blueprint editorial dos 2 livros** — `data/blueprint/blueprint-colecao-exemplo.json`.
   Pronto quando: 2 volumes, 7 segmentos, progressão conceitual e retomadas planejadas declaradas.
5. **Critérios de cobertura** — `CurriculumEngine.coverageReport`.
   Pronto quando: relatório lista objetivos sem destino editorial e bloqueia "capítulo concluído" nesses casos.

## P1 — Qualidade pedagógica e científica

6. **DUA 3.0 estruturado e auditável** — objeto por atividade + `PedagogicalEngine.validateDUA`.
7. **Clínica do Erro** — 4 componentes obrigatórios + `validateClinicaErro`.
8. **Três níveis com critérios reais** — `validateNiveis` confere o nível declarado contra os critérios, não só a existência de 3 itens.
9. **Atividades práticas de baixo custo** — bloco próprio + `validateAtividadePratica`.
10. **Auditoria matemática e conceitual** — `QualityEngine.auditMath` separa: verificável por código / conceitual / revisão humana com hash.
11. **Livro do Estudante e Guia do Professor independentes** — `EditorialEngine.buildPairedBooks` a partir da mesma `unitId`.
12. **Associação exercício↔objetivo** — campo `objetivoIds` por questão/atividade + matriz de rastreabilidade.

## P2 — Confiabilidade de produção

13. **Testes completos de navegador e PDF** — `.github/workflows/testes-completos.yml` instala Playwright/Chromium (resolve os 6 testes ignorados).
14. **Auditoria prática de acessibilidade** — checklist em `docs/08-TESTES-E-VALIDACAO.md` (teclado, leitor de tela, impressão, dispositivos).
15. **Controle de qualidade das exportações** — `tools/auditar-colecao.mjs --final` antes de exportar.
16. **Sincronização longitudinal** — somente se necessário; evidências MathLab por `unitId` (`docs/07-INTEGRACAO-MATHLAB-EVIDENCIAS.md`).

## Decisões evitadas (da auditoria)

- Não reconstruir o Aulas Visuais.
- Não concentrar tudo num único motor: responsabilidades separadas, contratos definidos.
- Não produzir os 2 livros em escala antes do piloto auditado.
