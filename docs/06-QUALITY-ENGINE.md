# 06 — QualityEngine

Arquivo: `js/quality-engine.js`

## Auditoria matemática honesta (deficiência 7)

Três camadas, sem prometer o que código não entrega:

1. **Verificável por código** — cálculos estruturados recalculados por mecanismo independente. `auditMath(material, confereFn)` recebe a função de conferência (no repositório: `confere` de `js/racional.js` / `tools/racional.mjs`, aritmética racional exata). Verifica também equivalência declarada entre enunciado/resolução/gabarito quando há `calculoId` ligado.
2. **Conceitual** — unidades, condições de validade, coerência gráfico/tabela/texto: o motor sinaliza onde revisar (campos `verificacao.modo: "conceitual"`), não certifica.
3. **Revisão humana** — registrada por versão + hash (`revisao` do contrato). Hash diferente do conteúdo atual = validação desatualizada.

Texto livre sem cálculo estruturado nunca é marcado como "conferido por código".

## Auditoria agregada

`auditCollection({curr, blueprint, materiais, confereFn, final})` junta: currículo, cobertura, pedagogia (DUA/Clínica/níveis/prática), editorial (pareamento/sincronia), matemática verificável e checklist de acessibilidade. No modo `final`, pendências viram bloqueantes (mesma convenção de `auditar-v2.js --final`).

## Acessibilidade

O motor confere o verificável em código (alt de figuras, ordem de títulos, contraste declarado) e emite o checklist de uso real de `docs/08-TESTES-E-VALIDACAO.md` para teclado, leitor de tela, impressão e dispositivos — que só teste humano/Playwright fecha.

## API

`auditMath(material, confereFn)`, `auditAccessibility(material)`, `auditCollection(ctx)`, `summarize(achados)` → `{bloqueantes, avisos, pendencias, podeExportar}`.
