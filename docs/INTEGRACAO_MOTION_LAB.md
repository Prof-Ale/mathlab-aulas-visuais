# Integração MathLab Motion Lab 0.1.0

## Objetivo

Receber projetos exportados pelo MathLab Motion Lab no MathLab Aulas Visuais sem confundir o contrato de cenas com os contratos de material didático ou de roteiro de vídeo.

## Contratos que permanecem distintos

- `mathlab.material/2`: conteúdo didático organizado em blocos.
- `mathlab.video/2`: narração, legendas, rótulos calculados, CTA e plano de cenas para vídeo curto.
- Motion Lab `0.1.0`: projeto de animação com cenas temporizadas, finalidade pedagógica, conteúdo, descrição visual, movimento, dados e equivalentes textuais.

O adaptador não converte cenas em frases de narração nem tenta encaixá-las em `mathlab.video/2`.

## Fluxo de importação

1. O professor cola ou seleciona o JSON do projeto Motion Lab no fluxo de importação JSON existente.
2. O app identifica `contractVersion: "0.1.0"` junto com `projectId`.
3. O módulo `js/motion.js` executa verificações estruturais básicas e interrompe a importação se encontrar falhas.
4. Cada cena é convertida em um bloco `visual` com finalidade, intervalo temporal, conteúdo, descrição visual, movimento e equivalente textual.
5. Fórmulas, definições e notas de acessibilidade são preservadas em blocos próprios quando presentes.
6. O projeto original completo é preservado em `meta.motionLabProject`; metadados resumidos ficam em `meta.motionLab`.

## Mapeamento

| Motion Lab | MathLab Aulas Visuais |
| --- | --- |
| `metadata.title` | `title` |
| `metadata.author` | `author` |
| `learning.stage` | `level` |
| `learning.objective` | `objectives[0]` |
| `learning.priorKnowledge` | `prerequisites` |
| `content.domain` | `discipline` |
| Cada item de `scenes` | Um bloco `visual` |
| `content.formulas` | Bloco `conceito` opcional |
| `content.definitions` | Bloco `nota` opcional |
| `accessibility.notes` | Bloco `acessibilidade` |
| Projeto completo | `meta.motionLabProject` |

## Limites atuais

- O adaptador faz verificações estruturais básicas; não substitui a validação integral pelo JSON Schema oficial nem as regras completas do validador do Motion Lab.
- Importar não significa renderizar. O MathLab Aulas Visuais não executa ainda o núcleo temporal nem os desenhos específicos do Motion Lab.
- Os blocos são uma representação editorial e consultável das cenas. A fidelidade executável permanece no projeto original preservado.
- A validação humana do material continua zerada após a importação, conforme as regras do MathLab Aulas Visuais.
- Não se declara aprovação matemática, inspeção visual ou acessibilidade testada apenas porque o arquivo foi importado.

## Próxima etapa

Implementar um adaptador de execução ou visualização que consuma o projeto preservado e utilize o núcleo temporal do Motion Lab, sem duplicar o motor nem substituir `js/video-render.js`. Essa etapa exige contrato de runtime e teste visual próprios.
