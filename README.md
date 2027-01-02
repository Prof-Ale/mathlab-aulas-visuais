# MathLab Aulas Visuais

> **▶ [Usar agora no navegador (GitHub Pages)](https://prof-ale.github.io/mathlab-aulas-visuais/)** · **📥 [Baixar versão offline única (`dist/mathlab-standalone.html`)](https://github.com/Prof-Ale/mathlab-aulas-visuais/releases/latest)** · **Licença:** [MIT](LICENSE)

**Versão do pacote:** `1.11.0` · **Motor (`js/core.js`):** `2.0.0` · **Contrato:** `mathlab.material/2` (versão menor `2.4`)  
*Fonte única de versão:* [`manifest.json`](manifest.json) (verificada automaticamente por `tests/manifesto.test.js`).

Ambiente de **autoria docente multidisciplinar** para criar, estruturar, editar, auditar, validar e exportar aulas, apostilas visuais e cadernos didáticos para **qualquer disciplina**: não apenas Matemática.

---

## Finalidade e público usuário

O **MathLab Aulas Visuais** apoia professores da Educação Básica (Anos Iniciais, Anos Finais, Ensino Médio, EJA), Educação Profissional, Ensino Superior, Pós-Graduação e Atendimento Educacional Especializado (AEE) na produção de materiais didáticos rigorosos, acessíveis e prontos para leitura digital ou impressão em A4.

- **Mediação pedagógica:** fundamentada na Psicologia Histórico-Cultural (mediação semiótica, passagem dos conceitos cotidianos aos científicos, Zona de Desenvolvimento Proximal e Desenho Universal para a Aprendizagem, DUA).
- **Respeito epistemológico:** a mediação pedagógica **não substitui** a epistemologia própria de cada disciplina; o formulário detecta e calibra o pedido conforme o tipo de conhecimento e a etapa de ensino.
- **Autoria humana no centro:** o site organiza e audita por regras, mas **somente o professor valida** o material antes do uso.

---

## Tipos de conhecimento contemplados

O núcleo (`js/core.js`, constante `EPISTEMIC`) contempla **7 tipos de conhecimento**:

| Tipo (`epistemicType`) | Áreas típicas |
| --- | --- |
| `formal` | Matemática, Lógica, Estatística, Álgebra, Geometria, Cálculo |
| `empirica` | Física, Química, Biologia, Ciências, Astronomia, Ecologia, Saúde |
| `interpretativa` | Filosofia, Sociologia, Literatura, Artes, Psicologia, Direito, Pedagogia |
| `historica` | História, Geografia humana, Arqueologia, Antropologia |
| `linguistica` | Português, Línguas estrangeiras, Redação, Gramática, Libras |
| `pratica` | Educação Física, Informática, Robótica, Música, cursos técnicos |
| `geral` | Temas gerais, mistos ou interdisciplinares |

Para assuntos que não cabem nos 7 perfis padrão, o professor pode gerar **pacotes de domínio** sob medida (`mathlab.domain/1`).

---

## Arquitetura: Skill / Gem / GPT + Site estático

O repositório reúne duas peças complementares que operam **sem servidor e sem chamadas automáticas a APIs externas**:

| Peça | Arquivos | O que faz | Onde roda |
| --- | --- | --- | --- |
| **Instruções de IA (Skill / Gem / Custom GPT)** | `skill/SKILL.md`, `gemini/GEM_INSTRUCOES.md`, `chatgpt/CHATGPT_GPT_INSTRUCOES.md` | Gera conteúdo didático estruturado em JSON (`mathlab.material/2`), sem inventar referências nem aprovar revisão | Claude (Skill), Gemini (Gem) ou ChatGPT (Custom GPT) |
| **Site estático** | `index.html`, `js/*.js`, `css/styles.css`, `dist/mathlab-standalone.html` | Monta o pedido, importa e normaliza o JSON, edita por blocos, versiona, audita, registra validação humana, compila livros e exporta | Navegador (GitHub Pages ou arquivo HTML único offline) |

> **Transferência manual para IA externa:** o site **não** realiza chamadas automáticas a APIs externas nem exige chave de API. O professor copia o pedido gerado na aba **Criar**, cola na ferramenta de IA de sua preferência e traz o JSON de volta para o site.

---

## Fluxo de trabalho completo

1. **Criar pedido:** na aba **Criar**, informe disciplina, etapa de ensino (com calibração pedagógica automática), tema, duração, seções modulares desejadas e, se quiser, **Fontes do autor** e **Regras do domínio**.
2. **Gerar conteúdo na IA externa:** clique em **Copiar pedido** e cole no seu Gem (Gemini), Skill (Claude) ou Custom GPT (ChatGPT). Também é possível gerar um **esqueleto offline** (sempre reprovado na auditoria até ser preenchido).
3. **Importar:** cole o JSON retornado em **Criar → Importar material**. O site exibe **avisos de importação** detalhando qualquer campo normalizado, cortado ou descartado.
4. **Editar, conferir e reparar:** edite bloco a bloco com histórico de versões (restaurar versão nunca apaga as anteriores). O cartão **Conferência e reparo** gera um pedido focado apenas nos blocos com pendências (`mathlab.repair/1`).
5. **Auditar:** execute a auditoria automática (10 categorias + verificador v2 + conferência de fontes e regras de domínio).
6. **Validar:** marque **"Revisei e valido este material"** na aba **Editor** informando o nome de quem revisou.
7. **Exportar:** baixe o material em HTML (Apostila completa A4, Material HTML, Pôster/Capa), imprima/salve como PDF pelo navegador, gere **PDF reproduzível e acessível** via CLI (`npm run pdf`), ou exporte em Markdown, JSON e SVG.

---

## Contrato `mathlab.material/2` e formatos auxiliares

- **Contrato principal:** `mathlab.material/2`, versão menor `2.4` ([`docs/CONTRATO_MATERIAL_2.md`](docs/CONTRATO_MATERIAL_2.md), [`schema/mathlab.material.2.schema.json`](schema/mathlab.material.2.schema.json), exemplo em [`schema/exemplos/exemplo-material2-1.json`](schema/exemplos/exemplo-material2-1.json)). Campos opcionais históricos: `claims`, `calculations`, `provenance`, `ecossistema` e `questions[].mathlab`; ver a documentação de contrato.
- **Formatos auxiliares:**
  - `mathlab.blueprint/1`: plano de curso/apostila por unidades.
  - `mathlab.unit/1`: unidade individual gerada a partir de um plano aprovado.
  - `mathlab.repair/1`: correção localizada apenas em blocos existentes.
  - `mathlab.domain/1`: pacote de regras de um domínio/assunto novo.
- **Interoperabilidade com o App Node (`mathlab-aulas-visuais-app`):** arquivos exportados pelo App em `mathlab.material/2` (como `tests/fixtures/app-export.mathlab.json`) são importados diretamente pelo site, preservando objetivos, referências, afirmações e proveniência, sempre chegando **sem validação humana**.

---

## Plano por unidades e memória acumulada

Na aba **Plano por unidades**, o professor pode estruturar obras maiores em etapas:

1. A IA propõe um plano (`mathlab.blueprint/1`, de 2 a 8 unidades com objetivos, dependências e tipos de bloco).
2. O professor **aprova o plano com nome e data** (alterar o plano depois invalida a aprovação e bloqueia novas unidades).
3. Cada unidade (`mathlab.unit/1`) é pedida e aplicada em ordem.
4. **Memória acumulada (`estadoAcumulado`):** o pedido de cada unidade carrega automaticamente o que já foi ensinado nas anteriores, sem repetição (ignorando maiúsculas e acentos) e com tetos explícitos: **24 termos**, **12 notações**, **16 pressupostos** e **12 exemplos/atividades**. Ao aplicar uma unidade, o site avisa se um conceito anterior foi redefinido.

---

## Pacotes de domínio

Os 7 tipos de conhecimento já vêm configurados. Em **Criar → Regras do domínio**, o professor visualiza o pacote ativo e pode criar um **Assunto novo** (`mathlab.domain/1`, módulo `js/dominios.js`) com blocos esperados, erros típicos, visuais válidos, cuidados de segurança e critérios de auditoria. O site normaliza o pacote, descarta itens inválidos com aviso e salva no navegador (incluído no backup da Biblioteca).

---

## Fontes do autor e rastreabilidade

Em **Criar → Fontes do autor** (`js/fontes.js`), o professor pode colar trechos de livros, normas ou anotações pessoais. As fontes selecionadas entram no pedido como base obrigatória numerada `[F1]`, `[F2]`, … com instrução de reescrita autoral e marcação explícita de uso.

- **Limites:** até **3.000 caracteres** por trecho salvo, **1.500 caracteres** por fonte no pedido, **6.000 caracteres** no total e no máximo **8 fontes** (com aviso quando houver corte).
- **Conferência na Auditoria:** detecta marcadores inexistentes, fontes selecionadas não citadas e sequências de **12 ou mais palavras** idênticas à fonte (possível cópia literal).

---

## Validação humana e auditoria automática

- **Nenhum material nasce validado.** Capa e caixa de autoria exibem *"Rascunho, aguarda revisão do professor"* até a validação explícita com nome e data.
- **Impressão digital do conteúdo (`hashConteudo`):** editar o texto ou aplicar um reparo torna a validação anterior **desatualizada**; alterar apenas aparência (logo/foto) preserva a validação.
- **A validação não viaja no arquivo:** qualquer JSON importado com revisão aprovada é rebaixado a rascunho com aviso.
- **Auditoria automática (`audit` e `js/auditar-v2.js`):** verifica estrutura, referências, segurança de SVG, coerência com o perfil de conteúdo (`completo`, `expositivo`, `expositivo_visual`, `pratica`), uso das fontes e regras de domínio. É uma conferência por regras e **não substitui a leitura crítica do professor**.

---

## Compilação de livros e cadernos

A aba **Livro** (`js/livro.js`) reúne vários materiais da Biblioteca em uma única obra HTML autocontida (imprimível em PDF pelo navegador):

- **Estrutura gerada:** capa, sumário navegável por links, ficha de revisão por capítulo, capítulos na ordem escolhida, glossário consolidado (ordem alfabética, sem repetição), caderno de respostas (opcional, movendo blocos de gabarito para o final) e referências consolidadas.
- **Honestidade editorial:** o livro só se declara validado quando **todos** os capítulos possuem validação humana atualizada.
- **Avisos prévios:** título repetido, capítulo sem blocos e exercícios sem gabarito.
- **Limitação conhecida:** números de página não aparecem no sumário HTML (o navegador não calcula paginação no DOM); os links internos funcionam normalmente.

### Livro de alta qualidade (PDF editorial, EPUB3 e DOCX)

Além do HTML, o mesmo livro pode virar **Markdown** (dialeto do Pandoc) e, a partir dele, **PDF de qualidade gráfica** (XeLaTeX), **EPUB3** e **DOCX** (Word/LibreOffice com equações nativas OMML e estilos por tipo de bloco via `tools/livro/reference.docx`). O JSON continua sendo a fonte de verdade.

- **Pelo app no navegador:** aba **Livro → 📚 Baixar Markdown (livro de alta qualidade)** (figuras SVG embutidas no próprio `.md`).
- **Na nuvem pelo GitHub Actions (sem instalar Pandoc nem XeLaTeX):** abra a aba **Actions → Gerar Livro (PDF, EPUB e DOCX) → Run workflow** (`.github/workflows/gerar-livro.yml`), escolha os JSONs de capítulos, modelo (`didatico`/`narrativo`), papel (`a4`/`a5`), formatos (`pdf,epub,docx,md`) e, se quiser, marque `pdfa` e `verificar` (conferência real com veraPDF 1.28.2). Os arquivos e relatórios saem como artefato para download.
- **Pela linha de comando (no seu computador):**

```bash
node tools/livro.mjs cap1.mathlab.json cap2.mathlab.json --titulo "Caderno de Matemática" --subtitulo "7º e 8º anos" --saida livro/
# opções: --formato pdf,epub,docx,md   --papel a4|a5   --modelo didatico|narrativo   --sangria 3   --pdfa   --sem-gabarito   --indice   --sem-glossario   --sem-referencias
node tools/livro.mjs --demo --saida /tmp/livro      # material de demonstração
```

- **Requisitos locais (para rodar no computador sem o workflow):** Pandoc 3 para PDF/EPUB/DOCX; TeX Live com XeLaTeX e `texlive-lang-portuguese` (hifenização) + fontes TeX Gyre para PDF; `rsvg-convert` (`librsvg2-bin`) para figuras SVG no PDF/DOCX e capa do EPUB; `--formato md` não exige Pandoc. Em Debian/Ubuntu: `apt install pandoc texlive-xetex texlive-latex-extra texlive-fonts-extra texlive-lang-portuguese fonts-texgyre librsvg2-bin`.
- **Modelos:** `didatico` (padrão: capa azul, número de capítulo grande, caixas coloridas por tipo de bloco, A4) e `narrativo` (livro de leitura: serifada clássica, capa clara, blocos discretos com filete lateral, páginas espelhadas com margens de livro, A5 por padrão; `--papel a4` continua valendo).
- **Ficha técnica (opcional):** `--editora "…" --isbn 978… --edicao "1ª edição" --ano 2026 --licenca "CC BY-NC-SA 4.0" --contato "…"`. A página só aparece com o que você informar; o ISBN é conferido pelo dígito verificador (aviso se estiver errado) e nunca é inventado. A ficha catalográfica (CIP) exige bibliotecário e não é gerada.
- **Modo gráfica:** `--sangria 3` gera páginas do formato final + 2 × 3 mm (capa de fundo cheio sangra de verdade), com margens somadas à sangria. Não inclui marcas de corte: informe à gráfica o formato final (A4 210 × 297 mm ou A5 148 × 210 mm) e a sangria.
- **Índice remissivo (opcional):** `--indice` lista cada termo do glossário com todos os capítulos em que ele aparece no texto (busca por palavra inteira, sem diferenciar acento). Só sai com glossário e pelo menos dois capítulos; os termos vêm do glossário, não de uma análise do texto inteiro.
- **PDF/A (`--pdfa`) e conferência com veraPDF:** `--pdfa` converte o PDF editorial para PDF/A-2b com Ghostscript (fontes embutidas, cores em sRGB, metadados de título e autor). A conformidade só deve ser declarada quando o **veraPDF** rodar sobre o arquivo gerado (opção `verificar` do workflow, que gera relatório XML e resumo com as regras aprovadas/reprovadas). PDF/A também não torna o PDF marcado para leitores de tela: para acessibilidade no livro, use o **EPUB3**.
- **O que sai:** capa, sumário, capítulos com número grande, caixas por tipo de bloco (LaTeX no PDF, CSS no EPUB3, estilos nomeados via `reference.docx` no DOCX), fórmulas (LaTeX no PDF, MathML no EPUB3, equações nativas OMML no DOCX), tabelas, figuras com legenda, glossário, caderno de respostas e referências.
- **Separação dos dois PDFs e limitações declaradas:** o PDF do LaTeX (`tools/livro.mjs`) serve para **impressão e gráfica** e **não é marcado para acessibilidade** (o formato acessível do livro é o **EPUB3**); o PDF marcado de apostila é gerado por `tools/gerar-pdf.mjs` (`npm run pdf`); sem ficha catalográfica nem marcas de corte; no navegador o livro gera Markdown e os demais formatos (PDF, EPUB3, DOCX) saem pelo workflow **Gerar Livro** ou localmente via CLI.
- **Crédito:** a ideia de "Markdown + Pandoc + XeLaTeX" vem de [romankurnovskii/markdown-to-pdf-book-converter](https://github.com/romankurnovskii/markdown-to-pdf-book-converter) (MIT); os arquivos de `tools/livro/` são originais deste projeto.

---

## Escritor Inteligente de Livros (`mathlab.book/1`)

A aba **Organizar → ✍️ Escritor de Livros** (`js/escritor-livro.js`, documentação em
`docs/11-ESCRITOR-LIVROS.md`) conduz uma obra inteira — didática ou não, de 30 a 500 páginas —
em seis etapas: **briefing e voz do autor** (com amostra real e ritmo medido), **pesquisa e
fontes** (verificação sempre humana), **esqueleto e capítulos**, **lotes de prompts** completos
para levar à LLM externa de preferência (Claude, ChatGPT, Gemini ou outra) e importar as
respostas juntando-as às seções com resumo de continuidade, **revisão conjunta** (análise local
de linguagem/coerência + lotes de continuidade, checagem factual, correção PT-BR e humanização
preservando a voz) e **diagramação e fechamento** (HTML paginado para imprimir/PDF, manuscrito
Markdown para o fluxo Pandoc → PDF editorial/EPUB3/DOCX, checklist e validação do autor).
Sem servidor, sem API e sem chave: nenhum texto sai do navegador sem o autor copiar o prompt.
O projeto inteiro exporta/importa em JSON (`mathlab.book/1`, schema em
`schema/mathlab.book.1.schema.json`).

## Geração de PDF (dois caminhos distintos)

O projeto separa explicitamente dois tipos de PDF:

1. **PDF de apostila marcado (Playwright / `tools/gerar-pdf.mjs`):**
   ```bash
   npm run pdf -- material.json saida.pdf     # a partir de um JSON do site ou do App
   npm run pdf -- --demo apostila-demo.pdf    # material de demonstração
   ```
   - Requer `playwright` com Chromium instalado (`npx playwright install chromium`) ou a opção `verificar` do workflow **Gerar Livro**.
   - Embute localmente as fontes OFL de `assets/fontes/` (Fredoka, Caveat, Nunito, Patrick Hand e Noto Sans Math), bloqueia requisições de rede, valida que cada folha gerou uma página sem cortes e normaliza metadados de data/ID (saída reproduzível byte a byte).
   - Gera **PDF marcado (tagged)** em `pt-BR` com estrutura de títulos, listas, figuras com `alt` e marcadores. A conformidade formal **PDF/UA-1** é conferida apenas quando o **veraPDF** (`--flavour ua1`) roda sobre o arquivo gerado (opção `verificar` do workflow).
2. **PDF editorial de livro para impressão e gráfica (XeLaTeX / `tools/livro.mjs` e workflow *Gerar Livro*):**
   - Produzido por Pandoc 3 + XeLaTeX (com modelos `didatico`/`narrativo`, A4/A5, sangria e `--pdfa` opcional). **Não é marcado para acessibilidade** — use o **EPUB3** como formato acessível do livro.
3. **Impressão rápida pelo navegador:** abra a aba **Apostila completa** (ou o HTML exportado) e use *Imprimir → Salvar como PDF*.

---

## Matriz de funcionalidades (implementado × experimental × planejado × outro projeto)

| Recurso | Situação | Onde está / Observação |
| --- | --- | --- |
| Editor por blocos, histórico de versões, Biblioteca em `localStorage`, busca, tema claro/escuro | **Implementado** | `index.html`, `js/app.js`, `js/core.js`, `css/styles.css` |
| Exportação **HTML** (Apostila A4, Material, Pôster/Capa, Livro), **Markdown**, **JSON** (`mathlab.material/2`) e **SVG** acessível | **Implementado** | `js/core.js`, `js/livro.js` |
| **PDF** via navegador e **PDF reproduzível/acessível** via CLI (`npm run pdf`) | **Implementado** | `tools/gerar-pdf.mjs` (requer `playwright` + Chromium) |
| Plano por unidades, memória acumulada, reparo localizado, pacotes de domínio e fontes do autor | **Implementado** | `js/core.js`, `js/dominios.js`, `js/fontes.js` |
| Auditoria automática v1/v2, validação humana por hash e verificação de acessibilidade (`tools/audit-a11y.js`) | **Implementado** | `js/core.js`, `js/auditar-v2.js`, `tools/audit-a11y.js` |
| **Tela Criar redesenhada**: quatro campos, estilo da apostila (lúdico, equilibrado ou acadêmico), DUA nos exercícios, uso ou não do avatar e personalização recolhível; saídas ao aluno sem estado de validação e sem frases de marca | **Implementado** | `js/app.js` (`estiloHtml`), `C.ESTILOS`, `tests/obra-do-zero.test.js` |
| **Pacote de roteiro de vídeo para o Estúdio Animação 2D** (contratos `mathlab.video/1` e `mathlab.video/2`): pedido de roteiro para a IA a partir de qualquer material, conferência da narração (tamanho, números por extenso, sem travessão longo, fatos rastreados aos blocos em modo rigoroso por padrão, rótulos calculados, CTA e plano de cenas) e pacote `.zip` (`script.json`, `captions.json`, `rotulos.json`, `cta.json`, `cenas.json`, `brief.md`, `mathlab-video.json` e `LEIA-ME.txt`). **O MathLab gera o roteiro e o pacote. O vídeo é renderizado no Estúdio Animação 2D.** | **Implementado** | `js/video.js`, `schema/video.v1.schema.json`, `schema/video.v2.schema.json`, `schema/exemplos/exemplo-video-v2.json`, aba Apresentação, `tests/video.test.js`. Renderização e cenas em [`Prof-Ale/studio-animacao-2d`](https://github.com/Prof-Ale/studio-animacao-2d) |
| **Obra do zero** (sem biblioteca e sem apostila): aba Apresentação gera slides HTML e .pptx a partir de Markdown, de material aberto ou da biblioteca; aba Livro aceita capítulos escritos ali mesmo; PowerPoint com fonte que se ajusta ao texto, lista numerada correta e figuras; capa editorial com trilha do material | **Implementado** | `C.fromMarkdown`, `js/pptx.js` (`autoFontSize`), `js/app.js` (`vApres`, `capituloAvulsoHtml`), `tests/obra-do-zero.test.js` |
| **Central de revisão** (barra nas abas Revisar): próximo passo, auditar de novo, pedir correção à IA, colar o JSON de correção (reparo ou material inteiro), antes e depois com notas e pontos resolvidos, desfazer, revisar português, ortografia e apresentação | **Implementado** | `js/app.js` (`acoesRevisaoHtml`), `tests/central-revisao.test.js` com Chromium |
| **Para fixar no MathLab**: catálogo dos 95 módulos de prática do MathLab (6º ano à 3ª série) gerado do contrato oficial do repositório-pai (`catalogo-modulos.json`, `mathlab.catalogo-modulos/1`, com BNCC, natureza do vínculo e revisão do professor; guard aborta se um id do contrato não existir no app ou vice-versa), pedido à IA com a lista da série, bloco de atividade com módulo, link direto (`MathLab/#id`), QR e meta de acertos, botão no Editor e aviso na auditoria para módulo inexistente. No Editor, sugestão automática determinística e explicável (primeiro interseção BNCC da unidade, depois texto) nasce **sugerida**: só o clique do professor aprova e grava `moduloId` + evidência, preservando as edições. Regerar com `node tools/gerar-catalogo-mathlab.mjs ../MathLab/catalogo-modulos.json ../MathLab/index.html --commit <sha-do-pai>` (`--check` confere se está em dia) | **Implementado** | `js/catalogo-mathlab.js`, `tools/gerar-catalogo-mathlab.mjs`, `tests/catalogo-mathlab.test.js`, `tests/modulos-sugestao-browser.test.js` |
| **Currículo Priorizado SP 2027**: matriz dos 69 objetivos individuais com bimestre, página, habilidade BNCC e evidências históricas; 138 dimensões autorais para planejar aprendizagem verificável; busca por segmento; separação explícita entre currículo oficial, evidências Codex, biblioteca local e lacunas; pacote de aprendizagem com módulo/grupo MathLab, unidade pareada aluno/professor e decisões DUA. O piloto em sala e a revisão humana permanecem pendentes; a matriz não declara a coleção concluída | **Implementado como instrumento de planejamento** | `data/curriculo/curriculo-sp-2027-estrutura.json`, `js/curriculum-engine.js`, `js/curriculo-sp-2027.js`, `data/pilotos/`, `tests/curriculum-registry.test.js` |
| **Planejar bimestre (etapa 1)** (`mathlab.plano-bimestre/1`): objetivos por ano/bimestre, indicações de possíveis agrupamentos por BNCC (sem equivalência didática automática), mapa de fontes com classificação (`lexical`, `semântica`, `inferência`, `sem evidência`) e separação em 5 camadas documentais, além de validação rigorosa de códigos BNCC por aula, teto automático de aulas e duração | **Implementado (requer validação docente)** | `js/planejamento.js`, `js/app.js` (`vBimestre`, `bimvalidar`), `tests/planejamento.test.js` |
| Estilo **Caderno ilustrado** (pauta opcional ou modo econômico sem linhas, números destacados via DOM seguro, fontes manuscritas offline e caixas por função) | **Implementado** | `js/core.js` (`destacarNumeros`, `toApostila`, `renderCleanCover`), `js/app.js`, `tests/pdf.test.js` |
| Flipbook do portfólio com **StPageFlip** (MIT, 44 KB, embutida) | **Implementado** | `assets/vendor/page-flip/` com a licença; sem rede, sem CDN |
| Diário de bordo e Portfólio docente (`js/racional.js`, `js/portfolio.js`, `tools/portfolio.mjs`) | **Experimental** | Schemas `diario.v1` e `portfolio.v1` em `schema/`; três perfis (escolar, processo seletivo, pós-graduação); saídas HTML A4, flipbook offline (StPageFlip) e PDF acessível pelo comando. Ver `docs/docs/07-diario-e-portfolio.md` |
| Renderização matemática **KaTeX 100% offline** (`$...$`, `$$...$$`, `\(...\)`, `\[...\]`, protegendo `R$`) | **Implementado** | `assets/vendor/katex/` (MIT, zero dependência npm) + `js/core.js` + `js/livro.js` + `dist/mathlab-standalone.html` |
| **Capa Clean sem foto do autor**, **arte de capa opcional** (prompt só da ilustração, sem texto e sem pessoas, para o Gemini/Nano Banana; o arquivo PNG, JPEG ou WebP até 3 MB volta pelo site, com texto alternativo) e proteção de `R$` e de `$$...$$` na renderização | **Implementado** | `js/core.js` (`renderCleanCover`, `buildCoverPrompt`, `coverArtOk`), `js/app.js` (aba Apostila visual), `tests/capa-formulas.test.js`. O site não gera a imagem: o professor leva o prompt à ferramenta de imagem e traz o arquivo |
| **Infográfico de Abertura** (sequência editorial 4 camadas) e **Seletor contextual do Professor Alê** (13 áreas) | **Implementado** | `js/core.js` (`renderOpeningInfographic`, `getProfessorAleContext`) + `js/app.js` |
| Exportação **PPTX** (slides a partir de qualquer material ou de um roteiro em Markdown, com figuras e fonte ajustada ao texto) | **Implementado** | `js/pptx.js` e aba Apresentação, direto no navegador (sem apostila e sem biblioteca) |
| **Livro na nuvem e CLI** (PDF editorial XeLaTeX, EPUB3, Word `.docx` via `reference.docx` e conferência opcional veraPDF `1.28.2`) | **Implementado** | `.github/workflows/gerar-livro.yml`, `tools/livro.mjs`, `tools/livro/reference.docx`, `tools/livro/caixas.lua` |
| Exportação **DOCX** de aulas individuais (App Node) e exportação Direção AB | **Outro projeto** | Implementadas nos repositórios irmãos [`mathlab-aulas-visuais-app`](https://github.com/Prof-Ale/mathlab-aulas-visuais-app) e [`MathLab-Editorial-System`](https://github.com/Prof-Ale/MathLab-Editorial-System) |
| Auditoria ABNT / revisão editorial assistida e consulta CrossRef/OpenAlex | **Outro projeto** | Implementados no repositório irmão [`ScriptaLab`](https://github.com/Prof-Ale/ScriptaLab) e no App Node |
| Integração direta com APIs de IA a partir do site | **Planejado / Fora do escopo do site estático** | O site permanece intencionalmente sem backend e sem chave de API |

---

## Identidade editorial e Personagem Oficial (Professor Alê)

As diretrizes visuais oficiais e a **Ficha Oficial do Personagem Professor Alê (Versão 1.0)** estão documentadas em [`docs/IDENTIDADE_EDITORIAL_E_PERSONAGEM.md`](docs/IDENTIDADE_EDITORIAL_E_PERSONAGEM.md), com referências oficiais em `assets/identidade/` e metadados estruturados em `js/core.js` (`EDITORIAL_IDENTITY` e `PROFESSOR_ALE_IDENTITY`):

- **Paleta oficial:** azul marinho (`#0D2B5B`), amarelo ouro (`#F7B500`), laranja (`#F57C00`) e fundo claro (`#F8F3E6` / branco), além das cores auxiliares de apoio (`#1E88E5`, `#2E7D32`, `#6A1B9A`, `#C62828`).
- **Identidade MathLab:** preservação integral dos logotipos oficiais (Selo Circular Marinho/Dourado e Logo Fundo Claro) sem alteração de formas ou cores principais.
- **Organização editorial definitiva de cadernos:**
  1. **Capa**: identidade MathLab, hierarquia tipográfica clara, título, subtítulo, autoria e identificação do estudante.
  2. **Folha de rosto**: título completo, autor, disciplina, ano escolar/etapa e identificação editorial limpa.
  3. **Infográfico de abertura**: síntese visual conceitual separada da folha de rosto, com linguagem e notação matemática corretas.
  4. **Miolo didático A4**: conceitos, exemplos resolvidos, representações visuais, situações-problema e exercícios graduados, com boa legibilidade e economia de tinta na impressão e leitura digital.
- **Capa:** a Capa Clean não leva foto nem avatar do autor. Mostra o emblema da área ou a arte de capa anexada pelo professor. O personagem aparece na caixa "Sobre o Autor", no Infográfico de Abertura e nos prompts de imagem, quando o professor escolhe a variação contextual.
- **Arquivos oficiais em resolução total:** `assets/identidade/originais/` guarda as quatro imagens como foram enviadas (ficha do personagem, grade multidisciplinar, selo circular e logotipo de fundo claro). Os arquivos de `assets/identidade/` e de `assets/` são cópias reduzidas para uso no site. Os logotipos não são recriados nem redesenhados.
- **Personagem oficial, Professor Alê (Prof. Alê Barbosa):** usado como elemento de identidade sem repetição excessiva nas páginas internas. Mantém consistência facial, óculos, cabelo curto, marca MathLab e estilo cartoon editorial, variando figurino, expressão, pose, objetos e cenário conforme a disciplina (Matemática, Física, Química, Biologia, Neuroanatomia, Psicologia, Psicanálise, Educação e AEE, Terapia Ocupacional, Filosofia, História, Tecnologia e Robótica, Educação Financeira).

---

## Funcionamento offline e privacidade

- **Zero backend e zero telemetria:** nenhum conteúdo autoral sai do navegador. Todos os projetos, versões, fontes, planos e pacotes de domínio ficam salvos apenas no `localStorage` do navegador (faça backup periódico pela aba **Biblioteca**).
- **Uso offline:** abra [`dist/mathlab-standalone.html`](dist/mathlab-standalone.html) diretamente no navegador (arquivo único autocontido). Tanto o site publicado (`index.html`) quanto o `npm run pdf` usam fontes OFL locais de `assets/fontes/` sem requisições externas ao Google Fonts.

---

## Instalação, uso e desenvolvimento

### Requisitos
- **Uso no navegador:** qualquer navegador moderno (ou GitHub Pages).
- **Desenvolvimento e testes:** Node.js `>= 20` (sem dependências obrigatórias no `package.json`).
- **PDF reproduzível (opcional):** Playwright + Chromium (`npx playwright install chromium`).

### Comandos
```bash
npm test                                  # executa todas as 65 suítes em tests/
npm run build                             # gera dist/mathlab-standalone.html
npm run pdf -- --demo apostila-demo.pdf   # gera PDF acessível e reproduzível (requer Playwright)
```

### Publicação e configuração de IA
Veja o passo a passo completo para configurar **Claude (Skill)**, **Gemini (Gem)**, **ChatGPT (Custom GPT)** e publicar no **GitHub Pages** (`.github/workflows/pages.yml`) em [`COMO_USAR_E_PUBLICAR.md`](COMO_USAR_E_PUBLICAR.md).

### Manter as instruções e versões em sincronia
- `manifest.json` é a fonte única de versões. Ao subir de versão, atualize primeiro `manifest.json` e depois os arquivos verificados por `tests/manifesto.test.js`.
- `skill/SKILL.md` é a fonte completa das instruções (v2.6.0: currículo 2027 e crosswalk, decisões DUA 3.0 e fixação no MathLab; antes, 2.5.1: reparo não obstrutivo com reconciliação sem ID, trava de integridade, identidade visual oficial MathLab e personagem Professor Alê, capas editoriais com título e pôster infográfico de página única); `gemini/GEM_INSTRUCOES.md` e `chatgpt/CHATGPT_GPT_INSTRUCOES.md` trazem o mesmo conteúdo integral (`tests/instrucoes.test.js` confere os campos, a versão em `manifest.json` e a integridade das seções).
- `chatgpt/plugin/` guarda o pacote do plugin do ChatGPT (`manifest.json`, `.codex-plugin/plugin.json` e `skills/mathlab-aulas-visuais/SKILL.md`), que substitui os GPTs personalizados após 11/12/2026. O teste confere que o `SKILL.md` do plugin é idêntico a `skill/SKILL.md` e que a versão do plugin acompanha `manifest.json`. Para publicar: zipar o conteúdo dessa pasta com o nome `mathlab-aulas-visuais-<versão>.zip`.
- Limite a conferir: a skill 2.6.0 tem cerca de 24 mil caracteres. O plugin e o Claude aceitam; para o Gem do Gemini e para um GPT antigo, confira se o campo de instruções comporta esse tamanho antes de colar.

---

## Testes e limitações conhecidas

- **Suíte automatizada:** `npm test` executa 65 arquivos de teste (`planejamento`, `core`, `instrucoes`, `motion`, `motion-browser`, `validacao`, `contrato`, `avisos`, `reparo`, `plano`, `app-bridge`, `pdf`, `dominios`, `livro`, `fontes`, `manifesto`, `illustrated-engine`, `capa-formulas`, `slides`, `ganchos`, `banco`, `ortografia`, `revisor-portugues`, `portfolio-perfis`, `central-revisao`, `ui-ux-roadmap`, `pptx-capa-personagem`, `obra-do-zero`, `video`, `arte-personagem`, `catalogo-mathlab`, `ptbr-fmt`, `curriculum-engine`, `curriculum-registry`, `pedagogical-engine`, `editorial-engine`, `quality-engine`, `traceability`, `dua-diretrizes`, `homologacao-integracao`, `isolab`, `standalone`, `etapa1-mrd-browser`, `plano-unidades-browser`, `mrd-indexeddb-browser`, `isolab-browser`, `b1-mrd-painel`, `b1-mrd-browser`, `validacao-docente-browser`, `modulos-sugestao-browser`, `scriptalab-bridge`, `escritor-livro`, `apostila-sumario-xss-browser`, `fiscal`, `ux1-busca-funcao`, `folha-investigacao`). Os testes end-to-end que dependem do `playwright` são ignorados automaticamente quando o pacote não está instalado.
- **Limitações conhecidas:**
  - No navegador, o site exporta HTML, Markdown, JSON, SVG e apresentações **`.pptx`** (`js/pptx.js`); o livro em **PDF editorial, EPUB3 e `.docx`** sai pelo workflow **Gerar Livro** no GitHub Actions ou localmente via `tools/livro.mjs` (o App Node segue com `.docx` de aula individual e Direção AB).
  - Persistência em `localStorage` depende do navegador/perfil local (use o backup JSON da Biblioteca).
  - No `npm run pdf`, emojis e alguns subscritos Unicode podem recorrer à fonte do sistema operacional.
  - A auditoria automática não substitui a revisão pedagógica e científica do professor.

---

## Histórico de versões

| Versão | Destaques |
| --- | --- |
| **1.6.0** *(motor 2.0.0, contrato 2.1)* | Redesign UI/UX v2 (3 grupos de navegação, modo escuro, busca na biblioteca, stepper de 4 passos), formulário pedagógico com calibração por etapa e seções modulares, emblemas editoriais geométricos por área (`emblemFor`), PDF reproduzível e acessível (tagged `pt-BR`), manifesto único de versões (`manifest.json`), incorporação da identidade editorial e da Ficha Oficial do Professor Alê v1.0. |
| **Em validação** *(26/11/2026, sem nova versão publicada — ver [`docs/VALIDACAO_EM_USO.md`](docs/VALIDACAO_EM_USO.md))* | KaTeX offline, Infográfico de Abertura, seletor contextual do Professor Alê, Capa Clean sem foto, arte de capa opcional e correções de fórmula em bloco e de `R$`, **slides HTML interativos** (Exportar → Apresentação em sala; gabarito fora por padrão), **banco de questões por habilidade BNCC** (`mathlab.bank/1`, só habilidades escritas no material, nunca inventadas) e **conferência de ortografia pt-BR offline** (Auditoria; só em páginas servidas por http, não no arquivo único), mais **revisão de português por regras** (crase, concordância, vícios de linguagem, períodos longos, gerúndios; registros didático e divulgação; motor copiado do ScriptaLab v0.4.0 em `js/ptbr` com hash, atualizado por `node tools/sincronizar-ptbr.mjs <pasta-do-ScriptaLab>`; só sinaliza) e **livro de alta qualidade** (Livro → Markdown; `tools/livro.mjs` e workflow *Gerar Livro* em PDF editorial, EPUB3 e DOCX). **Regra:** um recurso só sai de "Em validação" quando a linha dele em [`docs/VALIDACAO_EM_USO.md`](docs/VALIDACAO_EM_USO.md) estiver marcada **OK pelo professor**. |
| **1.5.x** | Plano por unidades (`mathlab.blueprint/1` e `mathlab.unit/1`), memória acumulada, conferência e reparo (`mathlab.repair/1`), pacotes de domínio (`mathlab.domain/1`), fontes do autor (`[F1]`…), compilação de Livro/Caderno e interoperabilidade com o App Node (`mathlab.material/2` v2.1). |
| **1.3 – 1.4** | Capa Clean, Folha de Rosto, Miolo Editorial Clean com pílula de página, etiquetas Histórico-Culturais e caixa *Minha Síntese*. |
| **1.2** | Remoção do teto de 6 páginas, perfis modulares (`completo`, `expositivo`, `expositivo_visual`, `pratica`) e auditoria coerente com o perfil. |
| **1.1** | Miolo A4 completo na aba *Apostila completa* e caixas de destaque (`callout`: dica, sabia, atenção, prova). |


## Estúdio MathLab Motion Lab

O grupo **Criar** inclui o Estúdio Motion Lab para importar projetos JSON 0.1.0, validar o contrato, pré-visualizar cenas no Canvas 2D, controlar a linha temporal e salvar o projeto como material MathLab.

A saída HTML reproduz a sequência temporal. O PowerPoint contém slides de cena com imagens estáticas rasterizadas e transições temporizadas. O projeto JSON original permanece preservado nos metadados do material.

A Biblioteca MRD permanece privada. A importação aceita somente o export controlado de metadados autorizados, sem PDFs, texto integral ou identificadores internos do Drive.

Documentação:
- [Integração Motion Lab](docs/INTEGRACAO_MOTION_LAB.md)
- [Integração MRD e Motion Lab](docs/INTEGRACAO_MRD_MOTION_LAB.md)
- [Etapa 1: Serviço Global MRD e Fluxos Editoriais](docs/ETAPA1_MRD_CENTRAL.md)
- [Integração Biblioteca MRD](docs/INTEGRACAO_MRD_MOTION_LAB.md)
- [Integração IsoLab — piloto Fase 1](docs/integracao-isolab/APROVACAO_PILOTO_FASE_1.md): catálogo congelado do IsoLab 0.12.1 (60 cenas, sync em build sem fetch em runtime), contrato 2.4 com bloco `ecossistema` validado e saídas write-once (slide com deep-link, apostila A4 com QR offline, plano SEDUC-SP, roteiro de vídeo curto e card de contingência offline). Só vínculos cena-objetivo aprovados são expostos; Física fora de escopo na base de Matemática, navegável sem rebaixamento.

## MathLab Illustrated Engine

Ilustrações vetoriais locais e acessíveis com reconhecimento conservador de padrões em Matemática, Física, Química, Biologia e História. A versão 1.2 acrescenta composição adaptativa por densidade textual, controle global e individual por bloco, prévia no Editor e prioridade para SVG autoral. A versão 1.3 acrescenta gráficos de funções afim e quadrática a partir de equações explícitas, com janela gráfica declarada e limites de coeficientes. A versão 1.4 inclui prompts visuais por bloco, anexação de imagens autorais e revisão docente vinculada a hash. A versão 1.5 acrescenta gráficos de barras a partir de categorias e valores explícitos. A versão 1.6 acrescenta gráficos de linhas e setores com dados estruturados e validação conservadora. A versão 1.7 acrescenta tabelas de frequência e histogramas com classes contíguas de mesma amplitude e frequências absolutas explícitas. A versão 1.8 acrescenta diagramas de dispersão com pares ordenados explícitos, sem inferir correlação. A versão 1.9 acrescenta diagramas de caixa com quartis calculados pelo método das metades e extremos observados. O contrato 2.4 mantém os campos novos opcionais e compatíveis com materiais anteriores. Consulte `docs/ILLUSTRATED_ENGINE_v1.0.md`.
