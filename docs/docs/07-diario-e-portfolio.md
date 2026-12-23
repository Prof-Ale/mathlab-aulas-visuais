# 07 — Diário de aula e portfólio para a direção

Como não há modelo definido pela escola ou pela rede, este desenho é livre e **genérico**. Se um modelo aparecer, o livro se adapta a ele: o diário continua sendo a fonte, só muda a montagem (`portfolio.v1`).

## 1. A ideia

```
diário de aula (o ano todo)  ──►  portfólio (escolhas editoriais)  ──►  PDF para a direção
 entradas, evidências,            período, seções, privacidade,
 avaliações agregadas             sua reflexão e próximos passos
```

- O **diário** (`schema/diario.v1.schema.json`) registra o que acontece: poucas linhas por aula, a habilidade trabalhada, uma evidência (foto de caderno, mural, quadro) e, quando houver avaliação, **contagens por item**.
- O **portfólio** (`schema/portfolio.v1.schema.json`) só escolhe o que mostrar e acrescenta a sua voz (apresentação, reflexão, próximos passos).
- O **gerador** (`tools/portfolio.mjs`) monta o livro em A4 e **recusa gerar** se houver risco de privacidade ou inconsistência.

Exemplo completo, com dados fictícios: `schema/exemplos/exemplo-diario.json` e `exemplo-portfolio-escolar.json`. Há um exemplo de configuração por perfil: `exemplo-portfolio-escolar.json`, `exemplo-portfolio-processo-seletivo.json` e `exemplo-portfolio-pos-graduacao.json`.

## 1.1 Perfis do portfólio

O mesmo diário alimenta três portfólios. O campo `perfil` do `portfolio.json` (ou `--perfil` na linha de comando) muda as seções padrão, os títulos e o que é mostrado.

| Perfil | Para quem | Seções padrão | O que muda |
|---|---|---|---|
| `escolar` (padrão) | direção e coordenação | cobertura curricular, linha do período, destaques, avaliações, evolução, reflexão | é o comportamento de sempre; arquivos antigos continuam válidos |
| `processo_seletivo` | banca, remoção, concurso, seleção | trajetória, competências com evidências, destaques, evolução, reflexão | até 3 práticas por turma; cada competência aponta registros do diário; sem tabelas longas de planejamento |
| `pos_graduacao` | programa de pós, mestrado, memorial | fundamentação, trajetória, destaques, avaliações, evolução, reflexão | questão de investigação, referências informadas por você e reflexão pedida em cada prática |

Campos novos e opcionais do `portfolio.json`:

- `perfil_profissional`: listas `formacao`, `atuacao`, `cursos` e `producao`, escritas por você.
- `competencias`: lista de `{ nome, descricao, entradas_ids }`. Cada `entradas_ids` aponta registros reais do diário.
- `fundamentacao`: `{ questao, texto, referencias }`. As referências são suas; o MathLab não cria nem confere citações. Revise na ABNT.

Os perfis para fora da escola **sempre exigem rostos borrados**, mesmo que a configuração diga `false` (a regra P14 avisa).

## 1.2 Saídas

```bash
node tools/portfolio.mjs diario.json portfolio.json --pacote saida/            # HTML, flipbook, mural e PDF
node tools/portfolio.mjs diario.json --perfil processo_seletivo --saida p.html
node tools/portfolio.mjs diario.json portfolio.json --flipbook folhear.html    # só o flipbook
node tools/portfolio.mjs diario.json portfolio.json --mural mural.html          # só o mural por turma
node tools/portfolio.mjs diario.json portfolio.json --pdf p.pdf                # só o PDF acessível
```

- **HTML em A4** (`portfolio.html`): o documento completo, com cabeçalhos de tabela marcados (`scope="col"`) e idioma `pt-BR`.
- **Flipbook** (`portfolio-flipbook.html`): arquivo único, funciona offline, com a biblioteca StPageFlip (MIT, em `assets/vendor/page-flip`) embutida. Cada seção (resumo, turma, reflexão) começa em página nova, como capítulo. Navegação: índice por seções com número de página, miniaturas das páginas, barra deslizante, ir direto à página, primeira e última página, barra de progresso e indicador com o nome da seção. O endereço aceita `#pagina=N` (começa naquela página, com ajuste ao intervalo válido) e acompanha a leitura sem empilhar histórico: voltar no navegador sai do livro. Ao girar a tela ou redimensionar, o livro repagina e volta para a mesma seção. Folheia com mouse, toque, botões, setas, PageUp/PageDown, Home e End; Esc fecha índice e miniaturas e sai da tela cheia. Zoom de leitura em cinco níveis de fonte (85% a 150%, botões A- e A+ ou teclas + e -) com repaginação preservando a seção; a pinça fica fora de propósito, porque conflita com o gesto de folhear. Botão de tela cheia com estado refletido. No celular, a barra de controles fica fixa embaixo, com alvos de toque de 48px, sem cobrir a página. Capa e contracapa têm identidade MathLab azul e ouro; a contracapa fecha o livro e entra no índice. Bloco que rola dentro da página ganha aviso visual de que há mais conteúdo. A mesma página traz a **versão em página corrida**, que aparece quando o JavaScript está desligado, quando a biblioteca falha ou quando a pessoa aperta "Ler em página corrida". Com "reduzir movimento" ligado no sistema, a animação some. O flipbook é apresentação: o documento de referência é o PDF e o HTML corrido.
- **Mural por turma** (`portfolio-mural.html`): arquivo único, funciona offline e sem JavaScript. Um registro, três vistas: o mesmo diário vira documento, livro e mural. No mural, cada turma tem colunas por bimestre e cada entrada vira um cartão com foto ou marcador da evidência, título curto, texto curto e selos de habilidade, data e destaque. Sem comentários, sem reações e sem link público: a ordem é editorial, por turma, bimestre e data. Foto embutida só entra se for imagem em dataurl e passar na regra de privacidade do P01; fora da regra, o cartão mostra a descrição da evidência, sem a imagem no arquivo. A mesma regra vale para as fotos de destaque do documento e do livro, mesmo se a função de montagem for chamada sem a verificação antes. Depois das colunas, cada turma ganha uma linha do tempo cronológica com todos os registros, no mesmo HTML e sem JavaScript.
- **PDF acessível** (`portfolio.pdf`): gerado pelo Chromium com marcação, árvore de estrutura, idioma e marcadores; o comando confere e avisa se faltar algum. Precisa do pacote `playwright`. Os pedidos de rede são bloqueados.
- No site (aba Diário e Portfólio): seletor de perfil, importação do `portfolio.json`, HTML, flipbook e mural por turma. A biblioteca StPageFlip vai embutida no pacote do site pelo build (`tools/build-v2-umd.js` injeta o arquivo vendor em `js/portfolio.js`), então baixar o flipbook funciona também abrindo o aplicativo do disco, sem rede. O PDF acessível sai pelo comando, não pelo navegador.

## 2. O que o livro contém

| Página | Conteúdo | Por que a direção quer ver |
|---|---|---|
| Capa | título, professor, escola, período, turmas, identidade azul e ouro | identificação |
| Contracapa | título, professor, escola, ano, turmas e fechamento | encerramento digno do livro e do documento |
| **Resumo** | apresentação + **matriz de cobertura** + **evolução por habilidade** | em uma folha: o que foi trabalhado e como foi |
| Capítulo por turma | linha do período, **destaques** com evidência, **avaliações** (acerto por item, erro mais frequente, o que você fez depois) | evidência concreta e ciclo formativo |
| Reflexão | sua análise e próximos passos | intenção pedagógica |
| Sobre este portfólio | origem dos dados, regras de privacidade, habilidades "a conferir" | honestidade |

### Matriz de cobertura

Linhas = habilidades; colunas = períodos. Cada célula mostra quantos registros trabalharam a habilidade e se houve avaliação dela. Estados:

- **ok** (verde): há registro;
- **lacuna** (vermelho): prevista no planejamento (`turmas[].habilidades_previstas`) e **sem registro**;
- **extra** (azul): trabalhada sem estar prevista;
- **—**: nem prevista nem trabalhada.

**Limite importante, dito no próprio documento:** a matriz mede o que foi **registrado**. Uma lacuna pode ser aula dada e não anotada. Por isso o diário precisa ser preenchido logo após a aula.

### Evolução por habilidade

Soma acertos e participantes dos itens de cada habilidade em cada avaliação e mostra a sequência (no exemplo, 43% → 78%). O documento avisa que compara itens de provas diferentes: **indica tendência, não é medida rigorosa**. São contagens de respostas, sem identificar estudantes.

## 3. Privacidade por desenho

1. **O diário não tem campo para nome de aluno.** Só turma e contagens.
2. **Fotos:** cada evidência declara `contem_rosto`, `rostos_borrados` e `autorizacao_imagem`. Com `exigir_rostos_borrados: true` (padrão), foto com rosto só entra se os rostos estiverem borrados.
3. **Lista de vigilância (`--vigiar nomes.txt`):** um arquivo **só seu**, com nomes de alunos, uma linha cada. Se algum nome aparecer em **qualquer** texto do diário ou do portfólio, nada é gerado. O arquivo nunca entra no JSON nem no livro.
4. **O arquivo da foto não fica no JSON** (`arquivo` é só uma chave). No aplicativo, as fotos vão para IndexedDB, redimensionadas e re-codificadas num canvas, o que descarta metadados como localização.
5. **Texto redigido por IA** só entra no livro depois de `revisada_pelo_professor: true`.

> Isto não substitui a orientação da escola sobre uso de imagem e dados de estudantes. A LGPD tem regras específicas para dados de crianças e adolescentes; confirme com a direção.

## 4. Regras de verificação do portfólio

| ID | Regra | Nível |
|---|---|---|
| P01 | Foto com rosto sem tratamento. Bloqueia se estiver em entrada em destaque; avisa nas demais | bloqueante / aviso |
| P02 | Código de habilidade ainda não conferido no documento oficial (sai como "a conferir" no livro) | aviso |
| P03 | Código usado que não está no catálogo de habilidades | bloqueante |
| P04 | Aula sem habilidade (não entra na matriz) | aviso |
| P05 | Ids duplicados; turma, período ou avaliação inexistente | bloqueante |
| P06 | Texto de IA não revisado pelo professor | bloqueante |
| P07 | Contagens impossíveis (acertos > n; n > participantes; erros típicos somam mais que as respostas incorretas) | bloqueante |
| P08 | Data da entrada fora do período | aviso |
| P09 | Nome da lista de vigilância encontrado | bloqueante |
| P10 | Entrada em destaque sem evidência | aviso |
| P11 | Competência com registro inexistente (bloqueante), fora do período ou das turmas escolhidos, ou sem nenhum registro (avisos) | bloqueante / aviso |
| P12 | Pós-graduação: prática em destaque sem reflexão | aviso |
| P13 | Perfil externo sem apresentação, ou com seção de trajetória, competências ou fundamentação sem conteúdo | aviso |
| P14 | Perfil externo com `exigir_rostos_borrados: false` (o valor é ignorado) | aviso |

Todas foram exercitadas com um diário quebrado de propósito, e o gerador não produziu arquivo. O texto do livro também é escapado: HTML colocado num tema ou descrição aparece como texto, não executa.

## 5. Como a entrada rápida deveria ser (para o aplicativo)

Ordem dos campos, pensando no celular, logo após a aula, em menos de um minuto:

1. Turma (lista) e data (hoje).
2. Tema (uma linha).
3. Habilidade (lista do catálogo, com a opção "adicionar").
4. Foto (câmera): o aplicativo pergunta "tem rosto?" e oferece borrar.
5. Resumo curto e, opcionalmente, reflexão.
6. Marcar **destaque** se for candidata ao portfólio.

Princípios: funcionar offline, salvar a cada campo, nunca perder o que foi digitado, lembrar de fazer backup.

## 6. Limites e pendências

- Os **códigos de habilidade do exemplo são ilustrativos** e não foram conferidos. O catálogo real deve ser montado a partir do documento oficial, com `verificado: true` só depois de conferido.
- As **fotos** do exemplo são marcadores de lugar. A inserção da imagem real (campo `dataurl`) depende do aplicativo ler o IndexedDB.
- O gerador gera HTML A4, flipbook, mural por turma e PDF acessível (este com Playwright). Imprimir pelo navegador continua possível, mas não garante a marcação para leitor de tela.
- O flipbook divide o conteúdo em páginas do tamanho da janela, então a divisão e o total de páginas mudam quando a janela muda. O índice e o redimensionamento trabalham por seção, não só por número de página. Tabelas longas continuam na página seguinte com o cabeçalho repetido; blocos que não cabem numa página inteira rolam dentro dela, com sombra e aviso indicando que há mais conteúdo. O zoom aumenta a fonte e repagina, então o total de páginas cresce nos níveis maiores.
- A paginação foi conferida com um ano fictício inteiro (4 turmas, 144 entradas) em janela de celular e de desktop. Toque em aparelho real e peso com fotos reais embutidas continuam dependendo da homologação do professor no aparelho dele.
- Sem modelo da escola, este formato é uma proposta; ajuste as seções em `portfolio.secoes`.
