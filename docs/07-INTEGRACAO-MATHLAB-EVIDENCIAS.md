# 07 — Integração com o MathLab por aprendizagem e evidência

Deficiência 10: hoje a integração é por módulo. A evolução liga **atividade do livro → prática específica → objetivo curricular → evidência → retomada**.

## Vínculo por atividade/questão (contrato 2.2)

```json
"mathlab": {
  "moduloId": "fra",
  "objetivoId": "OBJ-012",
  "unitId": "mathlab-colecao:v1:u03:c02",
  "evidenciaEsperada": "acertar 10 questões de equivalência",
  "retomadaSeDificuldade": "reler o bloco de barras e refazer o nível 1"
}
```

## Regras

- `moduloId` precisa existir no catálogo (`js/catalogo-mathlab.js`); inválido = bloqueante. `tools/verificar-catalogo.mjs` confere se o catálogo gerado está consistente com a fonte.
- O link leva o estudante ao módulo no contexto da unidade: `MathLab/#<moduloId>` + `unitId` registrado na evidência.
- Evidência: `{unitId, objetivoId, moduloId, resultado, data}` — alimenta o painel docente e a decisão de retomada. Sem evidência registrada, o objetivo fica "praticado", não "demonstrado", no relatório de cobertura.
- Retomada a partir da dificuldade observada usa a Clínica do Erro do capítulo correspondente.

## O que depende do MathLab (fora deste repositório)

Registrar resultado por `unitId`/`objetivoId` no ambiente MathLab e exibir no painel docente exige mudança naquele sistema. Este pacote define o contrato de evidência e valida o lado do livro; não finge que o painel já existe.
