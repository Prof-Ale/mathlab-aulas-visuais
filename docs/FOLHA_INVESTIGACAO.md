# Folha de Investigação MathLab, Fase 1

A Folha de Investigação transforma um bloco do Editor em uma página de investigação coerente: pergunta disparadora, visual SVG original, conta em passos com unidade, regra de bolso, erro comum e mini desafio. O professor escolhe a receita, o contexto e os parâmetros explícitos. O motor local calcula e desenha a partir da mesma fonte, sem rede, sem API paga e sem imagem de IA.

## Receitas da Fase 1

| Receita | Família | O que mostra |
|---|---|---|
| `geometria-medidas` | `geometria-medidas` | Perímetro, área e volume com unidade linear, quadrada e cúbica. |
| `fracoes-porcentagem` | `barra-partes` | Parte de um total em fração, quantidade e porcentagem, com hachura e rótulo. |
| `inteiros-deslocamento` | `reta-numerica` | Início, variação com sinal e chegada na reta numérica. |

Qualquer assunto entra por família visual, receita homologada, contexto e parâmetros. Receita nova exige cálculo, validação, textos, peso de página, texto alternativo e homologação do professor antes de virar catálogo.

## Contrato

A receita vive em `blocks[].illustration.recipe`, contrato `mathlab.material/2` versão 2.6. O schema é fechado: `kind`, `version`, `family`, `familyVersion`, `discipline`, `context`, `params`, `texts` e `status`. Parâmetros extras ou fora do intervalo são recusados em português claro. Materiais 2.4 e 2.5 continuam válidos; ausência de receita significa material legado sem folha.

## Revisão e estudante

A revisão docente usa o hash existente de ilustração, ampliado com receita, família, disciplina, contexto, parâmetros, textos, versão do motor e estado de vínculo QR aprovado. Mudou qualquer item, a revisão fica desatualizada.

A apostila do estudante é bloqueada quando há folha inválida ou sem revisão atual. A prévia do professor continua liberada. Resposta do desafio e nota do professor só aparecem no perfil docente.

## Acessibilidade e impressão

Cada visual tem título, descrição e legenda gerados dos dados, editáveis no campo de texto alternativo. Cor nunca é a única informação: há rótulo, posição, sinal e hachura. A folha usa largura total, peso próprio de paginação e `break-inside: avoid` em A4. Preto e branco e modo econômico removem fundos pesados e mantêm contorno, hachura e texto.

## QR

A folha não cria QR próprio. QR de módulo só entra no bloco com folha quando o vínculo MathLab está com status `aprovado`. Sugestão não aprovada não vira QR.

## Arquivos

- Motor puro: `js/folha-investigacao.js`.
- Integração de contrato, hash, paginação e apostila: `js/core.js`.
- Editor e prévia do aluno: `js/app.js` e `css/styles.css`.
- Schema: `schema/mathlab.material.2.schema.json`.
- Testes: `tests/folha-investigacao.test.js`.
