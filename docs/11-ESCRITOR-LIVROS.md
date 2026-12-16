# Escritor Inteligente de Livros — `mathlab.book/1`

Módulo aditivo do MathLab Aulas Visuais (aba **Organizar → ✍️ Escritor de Livros**,
`js/escritor-livro.js`) para produzir uma obra inteira — didática ou não, de 30 a 500 páginas —
sem servidor, sem API e sem chave. O desenho segue o que as ferramentas de escrita com IA fazem
de melhor (esqueleto antes da prosa, blocos curtos, criação separada da revisão, diagramação à
parte), adaptado ao princípio do MathLab: **a IA externa gera, o autor verifica e valida**.

## As seis etapas

1. **Briefing e voz do autor** — título, tipo de obra (didático, técnico, não ficção, ficção,
   memórias), público, meta de páginas, LLM de destino e tamanho do lote. A **voz** é capturada
   com amostra real do autor (o módulo mede ritmo de frase e diversidade lexical), traços, o que
   evitar, pessoa, tempo verbal e registro. A **Bíblia da obra** trava premissa, tese/arco,
   glossário, personagens/conceitos, regras e continuidade.
2. **Pesquisa e fontes** — perguntas antes da prosa. Cada fonte tem estado
   `pendente | verificada | descartada`; só o autor marca “verificada”, depois de abrir a fonte.
   Fonte pendente entra no prompt como hipótese com marcador `[VERIFICAR: ...]`; referência
   inventada é proibida em todos os prompts.
3. **Esqueleto e capítulos** — sumário, argumento/objetivo e tensão por capítulo, seções com
   objetivo e meta de palavras. O lote de esqueleto pede JSON estruturado e a importação cria os
   capítulos prontos. O texto de cada seção é editável direto na tela.
4. **Lotes para a LLM** — o coração do módulo. `planBatches` calcula o que falta por seção e
   gera lotes do tamanho configurado (padrão 1.600 palavras): uma obra de 500 páginas vira
   ~130 lotes curtos e coerentes, não um pedido gigante que perde o fio. Cada prompt é
   autossuficiente: briefing + voz (com amostra e ritmo medido) + Bíblia + fontes verificadas
   numeradas `[F1]…` + esqueleto + capítulo/seção + cauda do texto já escrito + tarefa do lote +
   **contrato de saída** com marcadores. A orientação muda conforme a LLM escolhida
   (Claude: tom/trecho longo; ChatGPT: escaleta/diálogo; Gemini: pesquisa/fontes) e conforme o
   tipo de obra (didático: situação → conceito → exemplo → erro típico → checagem; ficção: cena,
   desejo/obstáculo, diálogo com subtexto).
5. **Revisão conjunta** — análise local imediata (frases longas, clichês de IA, trechos
   repetidos, `[VERIFICAR]` restantes, legibilidade aproximada, distância do ritmo da amostra do
   autor, bloqueios de fechamento) + lotes de revisão para a LLM em passagens separadas:
   continuidade por capítulo, checagem factual por seção, correção de linguagem PT-BR e
   humanização — sempre preservando a voz, com a versão anterior guardada antes de substituir.
6. **Diagramação e fechamento** — HTML paginado autocontido (capa, sumário com links, quebra de
   capítulo, `@page` A5/16×23/A4, numeração) para imprimir ou salvar em PDF; manuscrito
   **Markdown com YAML** para o fluxo de alta qualidade já existente no repositório
   (Pandoc/XeLaTeX → PDF editorial, EPUB3, DOCX); lote de capa/sinopse; checklist de fechamento
   em 8 itens e validação nominal do autor. Com bloqueio aberto, só fecha com justificativa
   registrada — nunca em silêncio.

## Contrato de saída dos lotes

A LLM responde só com blocos marcados, o que torna a importação determinística:

```
<<<MATHLAB_BLOCO id="secao-cap-...-sec-...-parte-1" tipo="secao">>>
(texto do lote em Markdown simples)
<<<FIM_BLOCO>>>
<<<MATHLAB_BLOCO id="...-resumo" tipo="resumo-continuidade">>>
(o que foi estabelecido, termos novos, onde parou, o que retomar)
<<<FIM_BLOCO>>>
```

`applyResponse` junta o texto à seção certa (ou substitui, guardando a versão anterior), grava o
resumo de continuidade, aplica o esqueleto em JSON, guarda pesquisa como **pendente** (nunca como
verificada) e arquiva relatórios de revisão sem tocar no manuscrito. Resposta sem marcadores
também é aceita como bloco livre.

## Dados e limites honestos

- Formato `mathlab.book/1` (schema em `schema/mathlab.book.1.schema.json`); o projeto inteiro
  exporta/importa em JSON — esse arquivo é o backup da obra.
- Persistência em `localStorage` do navegador. Uma obra de 500 páginas (~210 mil palavras) cabe,
  mas o histórico de versões por seção é limitado a 20 para não estourar a cota; baixe o JSON com
  regularidade em obras grandes. Se o navegador recusar o salvamento (cota), a interface avisa de
  forma visível e cobra o backup em JSON — a falha nunca é silenciosa.
- Blindagem do manuscrito: aplicar um esqueleto novo sobre capítulos com texto exige confirmação
  explícita e guarda cópia restaurável dos capítulos anteriores (etapa 3); lotes de linguagem e
  humanização enviam no máximo 16.000 caracteres da seção, declaram o corte no prompt e a resposta
  só substitui o trecho enviado — a cauda não revisada é preservada intacta.
- Nenhuma chamada de rede: pesquisa “de verdade” acontece na LLM que o autor escolher (ou nas
  fontes que ele trouxer); o módulo organiza, cobra verificação e impede que hipótese vire fato.
- A análise local é por regras (não é um revisor gramatical completo nem substitui a leitura do
  autor); a correção fina de linguagem é um lote próprio para a LLM, revisado pelo autor.

## API do motor (Node e navegador, UMD sem dependências)

`createProject`, `normalizeProject`, `planBatches`, `buildPrompt`, `makeBatch`, `parseResponse`,
`applyResponse`, `persistProject`, `restoreOutlineBackup`, `analyzeText`, `analyzeProject`, `voiceMetrics`, `toMarkdown`, `toPrintHtml`,
`promptPack`, `exampleProject`, `render`. Testes em `tests/escritor-livro.test.js`.
