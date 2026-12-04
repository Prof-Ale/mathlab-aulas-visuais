# Sistema de Identidade Editorial — MathLab Aulas Visuais

**Versão:** 1.0.0  
**Responsável:** Prof. Alê Barbosa  
**Data de publicação:** 2026-12  
**Status:** Referência normativa — uso interno e por IAs de apoio à produção

---

## Sumário

1. [Fundamentos da Identidade](#1-fundamentos-da-identidade)
2. [Paleta Cromática Oficial](#2-paleta-cromática-oficial)
3. [Tipografia](#3-tipografia)
4. [Logomarca e Mascote](#4-logomarca-e-mascote)
5. [Palavras Proibidas como Identidade Gráfica](#5-palavras-proibidas-como-identidade-gráfica)
6. [Padrões dos 13 Elementos Editoriais](#6-padrões-dos-13-elementos-editoriais)
7. [Separação Documental](#7-separação-documental)
8. [Matemática e Fórmulas](#8-matemática-e-fórmulas)
9. [Arquitetura Pedagógica Obrigatória](#9-arquitetura-pedagógica-obrigatória)
10. [Versionamento e Proteções](#10-versionamento-e-proteções)

---

## 1. Fundamentos da Identidade

O MathLab Aulas Visuais é uma plataforma de autoria de apostilas educacionais desenvolvida por **Prof. Alê Barbosa**. Toda produção de material — seja via IA assistida ou edição manual — deve preservar os seguintes valores fundadores:

| Valor | Significado operacional |
|-------|------------------------|
| **Visualidade** | Matemática explicada com diagramas, tabelas e representações visuais |
| **Autoria clara** | Identificação de Prof. Alê em todos os documentos-filhos |
| **Currículo contextualizado** | Alinhamento com o Currículo SP-2027 (versão protegida) |
| **Equidade** | Acessibilidade DUA 3.0 em todos os materiais |
| **Integração pedagógica** | PHC como arcabouço estrutural, não decorativo |

### 1.1 Hierarquia documental (Editorial Blueprint)

```
Coleção
└── Volumes
    └── Segmentos
        └── Unidades
            └── Capítulos
```

Cada nível tem identificador único gerado pelo `editorial-engine.js` → `makeIds()`. IDs nunca são criados manualmente.

---

## 2. Paleta Cromática Oficial

| Token | Código HEX | Uso principal |
|-------|-----------|---------------|
| `azulMarinho` | `#0D2B5B` | Cor principal — cabeçalhos, fundo de capa, elementos de destaque |
| `amareloOuro` | `#F7B500` | Cor de destaque — títulos de seção, delineamento de boxes conceituais, ícones pedagógicos |
| `begeClaro` | `#F8F3E6` | Fundo de miolo — conforto visual de leitura prolongada |
| `brancoPuro` | `#FFFFFF` | Fundo de páginas técnicas e espaços neutros |
| `cinzaTexto` | `#333333` | Texto corrido do aluno — contraste WCAG AA garantido |

**Regra absoluta:** nenhuma cor fora desta paleta pode ser usada como cor de identidade de coleção. Variações de tons são permitidas apenas dentro de cada cor e somente para estados (hover em material digital, sombras em diagrama).

### 2.1 Contraste e acessibilidade

- Texto `#333333` sobre `#F8F3E6` → razão de contraste ≥ 4.5:1 (WCAG AA) ✔  
- Texto `#FFFFFF` sobre `#0D2B5B` → razão de contraste ≥ 7:1 (WCAG AAA) ✔  
- Texto `#0D2B5B` sobre `#F7B500` → verificar caso a caso; evitar para texto corrido  

---

## 3. Tipografia

| Uso | Família | Peso | Tamanho referência |
|-----|---------|------|--------------------|
| Título de capa | `Montserrat` ou similar sem-serifa geométrica | Bold (700) | 24–32 pt |
| Título de capítulo | `Montserrat` | SemiBold (600) | 18–22 pt |
| Texto corrido | `Source Serif 4` ou `Georgia` | Regular (400) | 11–12 pt |
| Enunciado de exercício | `Source Serif 4` | Regular (400) | 11 pt |
| Legenda de figura | `Montserrat` | Light (300) | 9–10 pt |
| Código/fórmula inline | `JetBrains Mono` ou `Courier New` | Regular | 10 pt |

**Nunca usar:** fontes decorativas, scripts, display fonts. O MathLab não é um cartaz; é material didático de uso diário.

---

## 4. Logomarca e Mascote

### 4.1 Logomarca

A logomarca MathLab Educação consiste em:

- Símbolo: representação visual abstrata de conceito matemático (ângulo, fração, progressão)
- Tipografia: `MathLab` em Montserrat Bold + `Educação` em Montserrat Light
- Cores: combinação `#0D2B5B` + `#F7B500` exclusivamente

**Restrições inegociáveis:**
- Palavras da lista proibida jamais podem ser incorporadas ao símbolo ou ao logotipo
- O logotipo não carrega adjetivos de estilo (ver Seção 5)
- Nenhuma IA deve redesenhar o logotipo sem instrução explícita do autor

### 4.2 Prof. Alê — Personagem-mascote

Elementos visuais fixos do personagem Prof. Alê:

| Elemento | Especificação |
|----------|--------------|
| Óculos | Redondos, fio fino, cor `#0D2B5B` |
| Cabelo | Curto, cor preta |
| Camisa | Azul-marinho `#0D2B5B` com detalhe em `#F7B500` |
| Expressão | Neutra-acolhedora; sem expressões exageradas |
| Estilo de traço | Vetorial flat; sem gradientes complexos |

O personagem aparece **apenas** na:
- Abertura de unidades (balão de fala com orientação pedagógica)
- Seção de dicas processuais (DUA 3.0 — engajamento)

Não usar o personagem em: capas, sumários, exercícios, gabaritos, páginas técnicas.

---

## 5. Palavras Proibidas como Identidade Gráfica

As palavras a seguir **nunca** podem ser usadas para nomear o estilo visual, o selo, o subtítulo de coleção ou qualquer campo de identidade gráfica do material:

```
FORMAL · EQUILIBRADO · ACADÊMICO · PREMIUM · AVANÇADO
BÁSICO · INTERMEDIÁRIO · CLÁSSICO · MODERNO · DINÂMICO
```

**Por quê:** essas palavras são genéricas, despersonalizam a marca MathLab, e foram identificadas como causa de inconsistência entre capa, sumário e material no Piloto 1 (Achado #1).

**O que usar no lugar:** identificadores de série educacional (ex.: `mathlab-fracoes-6ano`), nomes de coleção, ou o nome do projeto em camelCase/kebab-case.

---

## 6. Padrões dos 13 Elementos Editoriais

### 6.1 Capa (`capa`)

| Campo | Obrigatório | Regra |
|-------|------------|-------|
| `titulo` | Sim | Nome da unidade/capítulo; sem adjetivos de estilo |
| `subtitulo` | Sim | Deve ser `"Caderno do Aluno"` ou `"Guia do Professor"` |
| `estilo` | Sim | Código kebab-case da coleção; proibido valores da lista Seção 5 |
| `autor` | Sim | Sempre `"Prof. Alê Barbosa"` |
| `versaoCurricular` | Sim | Sempre `"SP-2027"` |
| `selo` | Não | Vazio para aluno; código de edição para professor |

**Consistência obrigatória:** o `titulo` da capa deve aparecer literalmente no primeiro item do `sumario` ou no campo `abertura.descricao`.

### 6.2 Cabeçalho de página (`header`)

- Esquerda: logomarca MathLab (versão horizontal compacta)
- Centro: vazio
- Direita: nome do capítulo em Montserrat SemiBold, `#0D2B5B`, 9 pt

Não exibir no Caderno do Aluno: informação de edição, versão do gerador, datas de auditoria.

### 6.3 Rodapé de página (`footer`)

- Esquerda: `© MathLab Educação — Prof. Alê Barbosa`
- Centro: número de página em formato `  3  ` (círculo `#F7B500`)
- Direita: vazio para aluno | `USO EXCLUSIVO DO PROFESSOR` em vermelho para guia

### 6.4 Sumário (`sumario`)

- Deve listar **exatamente** os mesmos títulos que aparecem no miolo
- Hierarquia: Capítulo → Seção → Subseção (máx. 3 níveis)
- Nunca incluir: números de páginas de gabarito no Caderno do Aluno
- Achado `EDA01` verifica correspondência sumário ↔ miolo automaticamente

### 6.5 Títulos de seção (`titulo_secao`)

| Nível | Estilo | Cor |
|-------|--------|-----|
| Capítulo (H1) | Montserrat Bold 18 pt, caixa alta | `#0D2B5B` sobre `#F7B500` |
| Seção (H2) | Montserrat SemiBold 14 pt | `#0D2B5B` |
| Subseção (H3) | Montserrat Medium 12 pt | `#333333` |

### 6.6 Boxes conceituais (`box_conceitual`)

Estrutura obrigatória:

```
┌─────────────────────────────────────────┐
│ 📐 CONCEITO                             │  ← fundo #0D2B5B, texto branco
│─────────────────────────────────────────│
│  Definição formal em texto corrido      │  ← fundo #F8F3E6
│  com exemplo visual quando possível.    │
└─────────────────────────────────────────┘
```

- Ícone no cabeçalho: emoji matemático ou ícone SVG flat `#F7B500`
- Nunca use formatação de box para auditoria ou comentários técnicos

### 6.7 Exemplos resolvidos (`exemplo_resolvido`)

Estrutura passo a passo (PHC — zona de desenvolvimento proximal):

```
Exemplo 1 — [título do exemplo]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Dados: ...
Passo 1: ...
Passo 2: ...
Passo 3: ...
Resultado: ⬛ ...
```

- Mínimo 3 passos por exemplo
- Fração deve aparecer em formato vertical LaTeX: `\frac{a}{b}` → renderizado como ½
- Nunca misturar resolução e enunciado de exercício na mesma caixa

### 6.8 Diagramas e ilustrações (`diagrama`)

- Formato SVG ou PNG com fundo transparente
- Legenda obrigatória em Montserrat Light 9 pt
- Alt-text obrigatório (DUA 3.0 — representação)
- Nunca incorporar texto de auditoria como legenda

### 6.9 Exercícios (`exercicios`)

| Campo | Obrigatório |
|-------|------------|
| `id` | Sim — formato `ex-{aula_num}-{seq}` (ex.: `ex-02-003`) |
| `enunciado` | Sim |
| `nivel_dificuldade` | Não (reservado para Guia do Professor) |
| `gabarito` | **Nunca no Caderno do Aluno** |

Numeração contínua por capítulo. IDs nunca reutilizados em outro capítulo.

### 6.10 Gabarito (`gabarito`)

**Caderno do Aluno:** campo `gabarito` deve estar **ausente** ou `null`.  
**Guia do Professor:** campo `gabarito` deve ter entrada biunívoca para cada `exercicioId`.

Achado `EDA05` verifica isso automaticamente (nível `bloqueante`).

### 6.11 Tabelas de síntese (`tabela_sintese`)

- Cabeçalho: fundo `#0D2B5B`, texto branco, Montserrat SemiBold 10 pt
- Linhas alternadas: `#F8F3E6` e `#FFFFFF`
- Primeira coluna: destaque em `#F7B500` quando for identificador
- Sempre incluir linha de legenda abaixo da tabela

### 6.12 Referências e fontes (`referencias`)

Formato ABNT 6023:2018 exclusivamente. Incluir somente em:
- Guia do Professor (seção técnica)
- Relatório de Auditoria (campo `fontesCurriculares`)

Nunca incluir bibliografias no Caderno do Aluno.

### 6.13 Autoria e créditos (`autoria`)

- **Todo documento** deve ter `metadados.autor = "Prof. Alê Barbosa"`
- Versão do gerador (`mathlab-aulas-visuais vX.Y.Z`) vai **apenas** no Relatório de Auditoria
- Datas de geração vão **apenas** no campo `_meta` (oculto ao aluno)
- Achado `EDA09` verifica presença e correção do campo autor

---

## 7. Separação Documental

Este é o princípio mais crítico, responsável pelo **Achado #4** e **Achado #7** do Piloto 1.

### 7.1 Três documentos distintos

| Documento | Destinatário | Conteúdo permitido | Conteúdo proibido |
|-----------|-------------|-------------------|------------------|
| **Caderno do Aluno** | Estudante | Conceitos, exemplos, exercícios, diagramas, abertura pedagógica | Gabarito, auditoria, versões, notas técnicas, referências |
| **Guia do Professor** | Docente | Tudo do aluno + gabarito, mediação PHC, objetivos detalhados, referências | Código-fonte de auditoria, logs, datas de build |
| **Relatório de Auditoria** | Equipe técnica | Achados EDA/HUM, versão do gerador, hashes, pendências | Conteúdo pedagógico de aluno |

### 7.2 Fluxo de exportação

```
material.v2 (JSON)
       │
       ├─► buildPairedBooks() ──► caderno_aluno.pdf
       │                     └──► guia_professor.pdf
       │
       └─► auditarEditorial() ──► relatorio_auditoria.json
```

O `editorial-engine.js → buildPairedBooks()` é o único ponto de separação. Nenhuma IA de apoio deve tentar separar os documentos manualmente.

### 7.3 Checklist de separação (EDA07)

Antes de exportar, verificar que nenhum dos seguintes existe no Caderno do Aluno:
- [ ] Códigos de regra de auditoria (ex.: `QM01`, `R04`, `EDA08`)
- [ ] Fragmentos JSON literais (`{`, `}`, `"nivel":`)
- [ ] Literais JavaScript (`true`, `false`, `null`, `undefined`)
- [ ] Termos técnicos de auditoria (`bloqueante`, `achado`, `pendencia`, `auditoria`)
- [ ] Versões de software (`v2.2`, `1.0.0`, `mathlab-aulas-visuais`)

---

## 8. Matemática e Fórmulas

### 8.1 Renderização de frações

**Obrigatório:** frações escritas com LaTeX `\frac{numerador}{denominador}`.

| Forma correta | Forma proibida |
|--------------|---------------|
| `\frac{3}{4}` | `3/4` (inline ambíguo) |
| `\frac{a+b}{c}` | `(a+b)/c` |
| `2\frac{1}{3}` | `2 1/3` |

### 8.2 Equações passo a passo

- Cada linha de desenvolvimento é um bloco LaTeX separado
- Usar `\therefore` ou `=` alinhado (ambiente `align`)
- Resultado final destacado com `\boxed{}`

### 8.3 Verificação automática (EDA04)

O módulo `editorial-audit-ext.js → verificarFormulas()` detecta:
- LaTeX incompleto (abre `{` sem fechar)
- Frações escritas como `a/b` em contexto de fórmula
- Ambientes LaTeX incorretos (ex.: `$$` não fechado)

Nível: **aviso** (não bloqueia exportação, mas deve ser corrigido antes da impressão).

---

## 9. Arquitetura Pedagógica Obrigatória

### 9.1 Psicologia Histórico-Cultural (PHC)

| Elemento PHC | Onde aparece no material |
|-------------|------------------------|
| Situação-problema desencadeadora | `abertura` — primeiro bloco de cada unidade |
| Conceito científico (ascensão do abstrato ao concreto) | `box_conceitual` + `exemplo_resolvido` |
| Mediação pelo professor | `guia_professor` — seção de mediação |
| Síntese coletiva | `tabela_sintese` ao final da unidade |

**Regra:** A PHC não é um rótulo. Cada seção deve demonstrar estruturalmente a mediação conceitual, não apenas mencionar "PHC" no texto.

### 9.2 Design Universal para Aprendizagem (DUA 3.0)

| Princípio DUA | Implementação obrigatória |
|--------------|--------------------------|
| **Engajamento** | Situação-problema contextualizada + escolha de nível de exercício |
| **Representação** | Alt-text em imagens + fórmula em LaTeX + texto corrido equivalente |
| **Ação e Expressão** | Múltiplos formatos de resposta (escrito, gráfico, oral via QR) |

**Verificação:** `pedagogical-engine.js → auditDUA()` valida os três princípios.

---

## 10. Versionamento e Proteções

### 10.1 Arquivos protegidos (nunca modificar)

| Arquivo | Razão |
|---------|-------|
| `schema/material.v2.schema.json` | Contrato JSON entre gerador e renderizador |
| `js/curriculo-sp-2027.js` | Currículo oficial homologado pela SEDUC-SP |
| `js/auditar-v2.js` | Gerado automaticamente por `tools/*.mjs`; editar somente os tools |

### 10.2 Arquivos de solução (este pacote)

| Arquivo | Versão | Propósito |
|---------|--------|-----------|
| `js/editorial-prompt.js` | 1.0.0 | Gerador de seção editorial para requisições de IA |
| `js/editorial-audit-ext.js` | 1.0.0 | Auditorias EDA01-EDA09 + HUM01-HUM05 |
| `tests/editorial-prompt.test.js` | — | Suite Jest para editorial-prompt.js |
| `tests/editorial-audit-ext.test.js` | — | Suite Jest para editorial-audit-ext.js |
| `data/pilotos/fracoes-6ano-pedido-v2.json` | v2 | Pedido-modelo melhorado com seção editorial |
| `docs/SISTEMA_IDENTIDADE_EDITORIAL.md` | 1.0.0 | Este documento |

### 10.3 Fluxo de integração sugerido

```
1. Instalar:
   cp js/editorial-prompt.js    <repo>/js/
   cp js/editorial-audit-ext.js <repo>/js/

2. Importar (browser):
   <script src="js/editorial-prompt.js"></script>
   <script src="js/editorial-audit-ext.js"></script>

3. Integrar no pipeline de requisição de IA:
   const secao = MathLabEditorialPrompt.gerarSecaoEditorial(config);
   // Incluir `secao` ao final de cada prompt enviado à IA

4. Integrar na auditoria antes de exportar:
   const { resumo } = MathLabEditorialAuditExt.auditarEditorial(material, {});
   if (!resumo.exportacaoPermitida) { /* bloquear exportação */ }

5. Adicionar nos GPT/Gemini instructions:
   Incluir conteúdo de data/pilotos/fracoes-6ano-pedido-v2.json como exemplo de uso
```

---

*Documento gerado como parte do pacote de melhoria editorial — Fase 1 (Problemas #1-7, Piloto Frações 6º Ano EF II).*  
*Referência interna: `mathlab-melhoria-editorial v1.0.0`*
