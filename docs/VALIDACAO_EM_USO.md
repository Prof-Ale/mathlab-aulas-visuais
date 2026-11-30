# Validação em uso real — MathLab Aulas Visuais

Este arquivo registra os testes feitos **pelo professor em uso real**. Testes automáticos (`npm test`) conferem regras de código, mas **não substituem o uso em sala**.

> **Regra:** um recurso só sai de **"Em validação"** no [`README.md`](../README.md) quando a linha dele abaixo estiver marcada **`OK`** pelo professor, com data. Nada aqui deve ser marcado `OK` por automação ou IA.

---

## 1. Recursos "Em validação" (desde 26/11/2026)

| Recurso | Como testar em 3 passos | Resultado (`OK` / `falhou` / `não testei`) | Data | Observação |
| --- | --- | --- | --- | --- |
| **KaTeX offline** (`$...$`, `$$...$$`, proteção de `R$`) | 1. Abra um material com frações/equações e valores em `R$` (ex.: exemplo de Matemática). 2. Desligue a internet (ou abra `dist/mathlab-standalone.html`) e exporte a apostila HTML. 3. Confira se as fórmulas renderizam limpas e se `R$ 65,00` continua texto normal. | não testei | | |
| **Infográfico de Abertura e seletor contextual do Professor Alê** | 1. Abra um material no Editor e vá em **Apostila visual / Capa**. 2. Troque a disciplina do seletor do Professor Alê e salve. 3. Abra a prévia da **Apostila completa** e confira se o infográfico de abertura aparece coerente e legível. | não testei | | |
| **Capa Clean sem foto e arte de capa opcional** | 1. Em um material, abra a prévia da Capa Clean e confirme que não há foto do autor. 2. Anexe uma imagem PNG/JPEG/WebP de capa com texto alternativo. 3. Exporte a apostila HTML e confirme que a capa cabe em 1 página A4. | não testei | | |
| **Slides HTML interativos** (`Exportar → Apresentação em sala`) | 1. Abra um material com exercícios e gabarito e vá em **Exportar → Apresentação em sala** (ou aba **Apresentação**). 2. Abra o arquivo HTML baixado no navegador e passe 3 slides com as setas. 3. Confirme que o gabarito não aparece por padrão. | não testei | | |
| **Banco de questões por habilidade BNCC** (`mathlab.bank/1`) | 1. Abra um material com questões numeradas e pelo menos uma habilidade BNCC escrita no texto. 2. Exporte o **Banco de questões (JSON)** e a **Lista de exercícios (HTML)**. 3. Confirme que só aparecem habilidades escritas no material (nenhuma inventada) e que o gabarito está pareado certo. | não testei | | |
| **Conferência de ortografia pt-BR offline** (Auditoria, via HTTP) | 1. Abra o MathLab publicado no GitHub Pages (ou servidor local HTTP; não funciona no arquivo único do disco). 2. Escreva de propósito 2 erros de ortografia em um bloco e vá em **Auditoria → Conferir ortografia**. 3. Confirme que os 2 erros são apontados com sugestões em português. | não testei | | |
| **Revisão de português por regras** (`js/ptbr`) | 1. Abra um material na aba **Auditoria** e clique em **Revisar português**. 2. Escolha o registro (didático ou divulgação) e leia os apontamentos (crase, concordância, gerúndios, períodos longos). 3. Confirme que os avisos fazem sentido e não alteram o texto sozinhos. | não testei | | |
| **Livro de alta qualidade** (`Livro → Markdown`, `tools/livro.mjs` e workflow *Gerar Livro*) | 1. Na aba **Livro**, selecione 2 capítulos e baixe o Markdown (ou rode **Actions → Gerar Livro** no GitHub). 2. Gere PDF, EPUB3 e DOCX e baixe os arquivos. 3. Abra cada um (PDF, leitor de EPUB e Word/LibreOffice) e confira capa, sumário, caixas e fórmulas. | não testei | | |

---

## 2. Itens "Não testei" do roteiro de acessibilidade

Baseado em [`docs/ROTEIRO_TESTE_ACESSIBILIDADE.md`](ROTEIRO_TESTE_ACESSIBILIDADE.md). Registre também o navegador e o leitor de tela usados na coluna *Observação*.

| Item de acessibilidade | Como testar em 3 passos | Resultado (`OK` / `falhou` / `não testei`) | Data | Observação |
| --- | --- | --- | --- | --- |
| **Teclado (sem mouse)** | 1. Tire a mão do mouse e navegue pela tela principal usando só `Tab` / `Shift+Tab` e setas nas abas. 2. Nos slides exportados, teste `←`/`→`, `Espaço`, `Home`/`End`, `O` (índice), `F` (tela cheia), `?` (ajuda) e `Esc`. 3. Confirme que o foco fica visível o tempo todo e nenhum controle prende o foco. | não testei | | |
| **Leitor de tela (NVDA / VoiceOver / TalkBack)** | 1. Abra a apostila HTML e os slides com NVDA (Windows) ou VoiceOver (macOS/iOS). 2. Navegue por títulos, listas, figuras SVG, fórmulas e selo de revisão ("Rascunho" ou "Validado"). 3. Confirme se títulos, descrições de figuras e troca de slide são anunciados com clareza. | não testei | | |
| **Contraste, modo escuro e uso sem cor** | 1. Alterne entre modo claro e modo escuro no app e abra a apostila HTML exportada. 2. Confira textos pequenos, rótulos de figuras e caixas de alerta/erro. 3. Confirme que toda informação com cor também tem texto ou ícone (não depende só da cor). | não testei | | |
| **Zoom 200% e 400% + Reduzir movimento** | 1. Aplique zoom de `200%` e depois `400%` no navegador (no app e na apostila exportada). 2. Confirme que nenhum texto é cortado ou sobreposto. 3. Ative "Reduzir movimento" no sistema operacional e confira se os slides deixam de animar. | não testei | | |
| **Uso em sala (projetor e leitura cognitiva)** | 1. Projete os slides HTML (ou `.pptx`) em um projetor real de sala de aula. 2. Vá até o fundo da sala e leia 3 slides seguidos. 3. Confirme se o tamanho da letra, o contraste e a densidade de texto permitem leitura confortável. | não testei | | |
| **Impressão real (A4 e slides em PDF)** | 1. Imprima (ou salve em PDF pelo navegador) uma apostila A4 completa. 2. Imprima também os slides em paisagem (1 por página). 3. Confirme que não há cortes de margem, figuras quebradas nem páginas em branco sobrando. | não testei | | |
