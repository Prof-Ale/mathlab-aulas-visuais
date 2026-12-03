# 00 — Arquitetura da evolução

## Princípio

Evoluir, não reconstruir. O núcleo atual (editor por blocos, biblioteca, versionamento, import/export JSON, auditoria estrutural, compilador de livros, PDF/EPUB3/DOCX) permanece. A evolução adiciona quatro motores especializados que conversam por contratos JSON, no mesmo padrão UMD sem dependências de `js/core.js` (funciona no navegador e no Node).

```
Currículo oficial (dados versionados)
        │
CurriculumEngine ── rastreabilidade ──► PedagogicalEngine
        │                                      │
        └──────────────┬───────────────────────┘
                       ▼
               EditorialEngine ──► Livro do Estudante (PDF/EPUB3/DOCX via compilador atual)
                       │       └─► Guia do Professor  (idem, pareado por unitId)
                       ▼
                 QualityEngine ──► relatório de achados + cobertura + evidências MathLab
```

## Os quatro motores

| Motor | Arquivo | Responsabilidade | Não faz |
|---|---|---|---|
| `CurriculumEngine` | `js/curriculum-engine.js` | Base curricular, validação de códigos, índice de objetivos, cobertura, rastreabilidade | Não escreve conteúdo didático |
| `PedagogicalEngine` | `js/pedagogical-engine.js` | DUA 3.0, Clínica do Erro, 3 níveis, atividade prática, mediação (Histórico-Cultural) | Não aprova material |
| `EditorialEngine` | `js/editorial-engine.js` | Blueprint da coleção, IDs estáveis, livros pareados sincronizados | Não exporta PDF (usa o compilador atual) |
| `QualityEngine` | `js/quality-engine.js` | Auditoria agregada: matemática verificável, curricular, pedagógica, editorial, acessibilidade (checklist) | Não certifica texto livre |

Módulo de apoio: `js/traceability.js` monta a matriz objetivo→capítulo→bloco→atividade→MathLab→evidência→retomada.

## Contratos

- Material continua `mathlab.material/2`; a evolução usa a versão menor **2.2** com campos opcionais (`docs/02-CONTRATO-2.2.md`).
- Currículo: `schema/curriculo.v1.schema.json`.
- Blueprint: `schema/blueprint-colecao.v1.schema.json`.
- Unidade pareada: `schema/unidade-editorial.v1.schema.json`.
- Achados de auditoria: `{nivel: bloqueante|aviso|pendencia, regra, onde, msg}` — mesmo formato de `auditar-v2.js`.

## IDs estáveis

Formato: `<colecao>:<volume>:<unidade>:<capitulo>` (ex.: `mathlab-colecao:v1:u03:c02`). IDs nunca são reutilizados; capítulo removido vira `status: retirado`, não some. É isso que permite rastrear objetivo, evidência e retomada ao longo da coleção.

## Fluxo de produção recomendado

1. Preencher e versionar a base curricular (P0).
2. Desenhar o blueprint dos 2 volumes / 7 segmentos e travar a cobertura (P0).
3. Produzir **uma** unidade piloto completa e auditá-la com os 4 motores (P1).
4. Só então produzir em escala, capítulo a capítulo, sem marcar capítulo como concluído com objetivo sem destino editorial.
