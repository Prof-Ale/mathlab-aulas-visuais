# MathLab Illustrated Engine v1.4

## Objetivo
Gerar ilustrações vetoriais pedagógicas determinísticas, acessíveis e offline, integradas ao renderizador editorial existente. O motor não substitui a validação docente nem presume equivalência entre palavras e conceitos.

## Pipeline
1. Recebe título, conteúdo, disciplina e tema do bloco.
2. Identifica padrões explícitos com regras conservadoras.
3. Registra tipo, confiança e evidência textual.
4. Renderiza SVG acessível apenas para padrões suportados.
5. O renderizador editorial aplica sanitização, paginação e exportação existentes.

## Representações disponíveis
- Matemática: frações com valores explícitos, reta numérica de inteiros, razão/proporção com dois valores explícitos, figuras geométricas nomeadas (triângulo, quadrado, retângulo e círculo), gráfico de função afim e gráfico de função quadrática com equação explícita.
- História: linha do tempo com dois ou mais anos explícitos entre 1000 e 2100.
- Química: molécula de água somente quando a fórmula H2O aparece explicitamente.
- Biologia: esquemas distintos de célula vegetal e célula animal, apenas quando o tipo celular é nomeado.
- Física: vetor com componentes explícitas na notação vetor (x, y) e pêndulo simples nomeado.

## Segurança pedagógica
- Sem evidência suficiente, o motor não gera imagem.
- Não usa rede, APIs externas, fontes remotas ou imagens de terceiros.
- Os SVGs incluem título e descrição acessíveis.
- Valores fora dos limites retornam saída vazia.
- As representações são esquemáticas e não substituem demonstrações ou explicações textuais.

## Evolução
A expansão para outras disciplinas exige padrões documentados, evidência de entrada, limites de validade e testes positivos/negativos próprios. Novos padrões não devem ser ativados por correspondência lexical ambígua.


## Critério de expansão multidisciplinar
Cada representação nova exige vocabulário de identificação inequívoco, limites de entrada, descrição acessível e testes que demonstrem tanto a geração correta quanto a recusa diante de evidência insuficiente. Os esquemas não substituem modelos científicos completos nem diagramas específicos fornecidos pelo professor.

## Composição editorial adaptativa (v1.2)

O motor calcula uma sugestão de composição com base na extensão e na estrutura do texto do bloco:
- `focus`: texto breve, com a figura em destaque central.
- `side`: texto de extensão intermediária e estrutura simples, com figura ao lado.
- `stacked`: texto longo ou com listas, títulos e tabelas, com figura abaixo do texto.

A composição automática é uma sugestão determinística, não uma avaliação semântica da qualidade do texto. O professor pode sobrescrevê-la por bloco no Editor. O peso da ilustração também entra no orçamento editorial da página para reduzir aglomerações e transbordamentos.

## Controles docentes

- Controle global em Apostila completa: `poster.illustrationsEnabled`.
- Controle individual: `blocks[].illustration.enabled`.
- Composição por bloco: `blocks[].illustration.layout`, com `auto`, `side`, `stacked` ou `focus`.
- A prévia no Editor só aparece quando existe uma correspondência segura e o estilo Caderno ilustrado está ativo.
- SVG autoral do professor tem prioridade sobre a geração automática.
- A geração continua local e offline. Nenhuma imagem é enviada para serviços externos.

## Contrato de material 2.2

O campo `blocks[].illustration` é opcional e aditivo. Materiais 2.0 e 2.1 continuam válidos. A ausência do campo equivale a geração permitida e composição automática, desde que o professor tenha ativado o estilo Caderno ilustrado.

## Gráficos de funções (v1.3)

- Função afim: exige uma equação explícita no formato `y = mx + b` ou `f(x) = mx + b`, com coeficientes identificados.
- Função quadrática: exige uma equação explícita no formato `y = ax² + bx + c` ou `f(x) = ax^2 + bx + c`; coeficientes omitidos na expressão são interpretados pela notação algébrica usual (coeficiente unitário ou termo nulo).
- A janela gráfica fixa é x de −5 a 5 e y de −10 a 10. Os coeficientes têm módulo máximo 5. A janela é um recorte de visualização, não uma afirmação sobre domínio ou imagem da função.
- Equações múltiplas no mesmo bloco, expressões ambíguas e coeficientes fora dos limites são recusados.
- O gráfico inclui eixos, grade, escala numérica, curva e descrição acessível. Trechos fora da janela são recortados por amostragem, sem alterar a expressão.

A visualização é esquemática. Não calcula raízes, vértice, domínio, imagem ou intervalos de crescimento. Esses elementos só devem aparecer quando forem calculados e validados separadamente.

## Assistência visual por IA e revisão docente (v1.4)

O Editor oferece um prompt contextual por bloco para ferramentas externas de geração de imagem. O prompt:
- inclui disciplina, etapa, título e trecho de origem;
- solicita uma imagem original de apoio;
- proíbe acréscimo de fatos, valores, fórmulas e relações não sustentados pelo texto;
- pede ausência de palavras e números dentro da imagem, para evitar erros de renderização tipográfica;
- mantém o arquivo gerado fora do fluxo automático até o professor anexá-lo e revisar sua adequação.

Imagens PNG, JPEG e WebP podem ser anexadas individualmente ao bloco, até 3 MB antes da otimização local. O texto alternativo é editável. Uma imagem autoral anexada tem prioridade sobre a geração automática do motor.

### Registro de revisão por bloco

Cada bloco visual pode registrar:
- nome de quem revisou;
- data e hora da revisão;
- hash de integridade do conteúdo, da figura, da configuração de composição e da versão do motor.

O status só aparece como revisado quando o hash registrado corresponde ao estado atual. Alterar conteúdo, SVG, imagem, layout ou versão do motor torna a revisão desatualizada. Essa revisão local não aprova o material inteiro nem substitui a validação pedagógica final.

## Contrato 2.3

O campo opcional `blocks[].illustration` agora admite `reviewed`, `reviewHash`, `reviewedBy` e `reviewedAt`. Os campos são aditivos. A normalização atualiza materiais anteriores para a versão 2.3 ao emitir a estrutura de revisão.


## Gráfico estatístico de barras (v1.5)

- O motor reconhece o padrão somente quando o bloco identifica explicitamente "gráfico de barras" ou "gráfico de colunas".
- Os dados precisam estar em linhas no formato "Categoria: valor", com duas a oito categorias distintas.
- Os valores devem ser numéricos, não negativos e limitados a 100.000. Categorias repetidas, valores negativos, ausência de dados ou excesso de categorias são recusados.
- O gráfico apresenta escala vertical, grade, barras, valores e rótulos de categoria. O título e a descrição acessível registram a quantidade de categorias e os dados usados.
- O motor não calcula frequências, percentuais, média, mediana, moda, amplitude ou inferências estatísticas. Ele apenas representa os pares categoria/valor fornecidos explicitamente.
- Rótulos são escapados antes de entrar no SVG. A geração permanece local, determinística e offline.


## Gráficos de linhas e setores (v1.6)

### Gráfico de linhas
- Reconhecido apenas quando o título ou conteúdo nomeia explicitamente "gráfico de linhas".
- Exige de duas a oito observações no formato "Rótulo: valor", em linhas separadas, sem rótulos repetidos.
- Mantém a ordem em que as observações aparecem. O motor não interpreta datas nem reordena pontos.
- Aceita valores negativos e positivos limitados a 100.000 em módulo. Dados constantes ou malformados são recusados.

### Gráfico de setores
- Reconhecido apenas quando o título ou conteúdo nomeia explicitamente "gráfico de setores" ou "gráfico de pizza".
- Exige de duas a seis categorias distintas com valores não negativos, limitados a 100.000, e total maior que zero.
- Calcula os percentuais como participação de cada valor no total informado. O total e os percentuais são resultados aritméticos dos dados fornecidos, não dados externos.
- Categorias sem valor, valores negativos, total nulo ou excesso de categorias são recusados.

Ambos os gráficos escapam os rótulos, incluem título e descrição SVG acessíveis e são gerados localmente. Nenhum deles infere observações ausentes, frequência, tendência causal ou previsão.


## Tabelas de frequência e histogramas (v1.7)

- Reconhece somente quando o título ou conteúdo nomeia explicitamente "tabela de frequência" ou "histograma".
- Cada linha deve informar uma classe numérica e sua frequência absoluta inteira, no formato `0-10: 4` ou `0–10: 4`.
- Exige de duas a oito classes contíguas, sem lacunas ou sobreposição, de mesma amplitude e com limites crescentes.
- Frequências devem ser inteiras, não negativas, limitadas a 100.000 por classe, e a soma deve ser positiva e não exceder 100.000.
- A tabela calcula frequência relativa percentual e frequência acumulada a partir das frequências fornecidas.
- O histograma usa barras adjacentes, com a altura proporcional à frequência absoluta. Como as classes têm amplitude igual, a comparação das alturas é válida.
- Classes desiguais, não contíguas, incompletas, com frequências negativas ou total nulo são recusadas.
- O motor não cria observações individuais nem estima dados ausentes. A tabela e o histograma são representações dos intervalos e frequências informados pelo autor.


## Diagrama de dispersão (v1.8)

- Reconhecido somente quando o título ou conteúdo nomeia explicitamente "diagrama de dispersão" ou "gráfico de dispersão".
- Exige de dois a doze pares ordenados, um por linha, no formato x; y. O ponto e vírgula separa as coordenadas e permite usar vírgula decimal, como 2,5; 3,75.
- As coordenadas devem ser numéricas e ter módulo máximo de 100.000. Pares malformados, incompletos, repetidos em sua totalidade ou acima do limite são recusados.
- Os pontos são representados individualmente em eixos escalados a partir dos valores fornecidos. Os limites visuais recebem apenas margem gráfica, sem criar observações.
- Não traça reta de tendência, não calcula coeficiente de correlação e não classifica associação. A disposição visual dos pontos não autoriza inferência automática.
- SVG inclui título, descrição acessível e identificação dos eixos. A geração é local, determinística e offline.


## Diagrama de caixa (v1.9)

- Reconhecido somente quando o título ou conteúdo nomeia explicitamente "diagrama de caixa" ou "boxplot".
- Exige de cinco a trinta observações numéricas, uma por linha, com módulo máximo de 100.000 e pelo menos dois valores distintos.
- Calcula mínimo, primeiro quartil, mediana, terceiro quartil e máximo. Os quartis são calculados pela mediana das metades, excluindo a mediana central quando a quantidade de observações é ímpar.
- Os extremos dos bigodes são o mínimo e o máximo observados. O motor não aplica regra de 1,5 × amplitude interquartil nem classifica valores atípicos.
- Dados insuficientes, constantes, malformados ou fora dos limites são recusados. O motor não inventa observações nem remove valores.
- A descrição SVG acessível explicita os cinco números e o método de cálculo dos quartis. A geração permanece local, determinística e offline.
