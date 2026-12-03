# DUA 3.0 como fundamento da produção autoral

## Diretriz

Todo material produzido pelo MathLab Aulas Visuais incorpora, desde a concepção, os princípios e as Diretrizes do Desenho Universal para a Aprendizagem 3.0 (CAST), considerando a variabilidade dos estudantes, a identificação e a redução de barreiras e o desenvolvimento da autonomia. A aplicação é contextualizada, intencional e verificável, e respeita os objetivos e a natureza de cada área do conhecimento.

Os quatro fundamentos permanentes, cada um com sua função:

1. Psicologia Histórico Cultural: desenvolvimento, apropriação dos conhecimentos e mediação.
2. DUA 3.0: desenho das oportunidades de aprendizagem e redução de barreiras.
3. Arquitetura pedagógica: organização intencional de objetivos, conteúdos, estratégias e avaliações.
4. Auditoria científica e disciplinar: validade conceitual, precisão e qualidade do material.

## Limites que o sistema respeita

- DUA não é checklist. Oferecer texto, vídeo e imagem amplia formatos, mas não garante desenho universal. O objetivo matemático permanece e o caminho varia.
- DUA não é garantia de acessibilidade. Acessibilidade técnica, qualidade pedagógica e adequação ao contexto têm verificações próprias.
- O motor confere a forma e a coerência mínima das decisões. Se o desenho é bom para aquela turma, só o professor decide, e a revisão dele fica registrada com revisor e hash.

## Confronto com a estrutura existente

A proposta original sugeria cinco componentes novos (DUAEngine, BarrierAnalyzer, LearningOptionsEngine, DUAAudit, DUAReview). Antes de criar arquivos, comparei com o que o repositório já tem:

| Proposta | O que já existe | Decisão |
| --- | --- | --- |
| DUAEngine | `PedagogicalEngine.validateDUA` já valida o objeto DUA, mas aceitava qualquer texto não vazio | Estendido, sem motor novo |
| BarrierAnalyzer | Campo `barreirasPrevistas` | Cada decisão agora traz a sua `barreira` |
| LearningOptionsEngine | Campos `apoios` e `alternativasResposta`, e o pedido à IA | Mantidos; o pedido à IA segue como está |
| DUAAudit | Regras DUA01 a DUA06 | Somam-se DUA10 a DUA16, ligadas aos pontos das Diretrizes |
| DUAReview | Revisão do professor com hash no contrato | DUA20 exige `revisaoProfessor` com revisor e hash |

Único arquivo novo: `js/dua-diretrizes.js`, a referência estruturada (3 princípios, 9 diretrizes, 36 pontos de verificação) com a terminologia da tradução brasileira da 3ª edição, Figura 3.1, p. 63.

## Formato da decisão de desenho

```json
"dua": {
  "decisoes": [
    {
      "ponto": "2.2",
      "barreira": "notação algébrica ainda nova para parte da turma",
      "decisao": "O estudante escolhe entre a balança desenhada e a equação escrita para representar a situação.",
      "relacaoObjetivo": "Continua determinando o valor desconhecido de uma equação do 1º grau."
    }
  ],
  "revisaoProfessor": { "revisadoPor": "", "hash": "", "ajustes": "" }
}
```

## Regras novas

| Regra | Nível | Quando |
| --- | --- | --- |
| DUA10 | bloqueante | ponto que não existe nas Diretrizes 3.0 |
| DUA11 | bloqueante | decisão sem barreira ou sem descrição |
| DUA12 | aviso | não diz como o objetivo matemático se mantém |
| DUA13 | aviso | nenhuma decisão toca um dos três princípios (pode ser escolha) |
| DUA14 | pendência | DUA sem decisões ligadas aos pontos (formato antigo continua válido) |
| DUA15 | aviso | texto de decisão repetido, indício de cópia |
| DUA16 | aviso | decisão curta demais para ser verificável |
| DUA20 | pendência | revisão do professor ausente |

## Próximos movimentos

1. Conferir os nomes dos pontos contra o livro e ajustar o que a tradução tiver feito diferente.
2. Incluir no pedido à IA o formato `decisoes` com os pontos relevantes à unidade.
3. Validar com a unidade piloto e só então tornar DUA14 bloqueante na auditoria final.
