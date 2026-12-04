# Diagnóstico — MathLab Aulas Visuais

**Tipo:** Relatório de Diagnóstico Editorial  
**Fase:** Pré-intervenção — Piloto Frações 6º Ano EF II  
**Data:** 2026-12  
**Responsável:** Análise solicitada por Prof. Alê Barbosa

---

## 1. Escopo do Diagnóstico

Análise dos **7 problemas editoriais** identificados no primeiro piloto (Matemática, 6º ano, frações, 5 aulas) e mapeamento dos **pontos de intervenção** no repositório `Prof-Ale/mathlab-aulas-visuais`.

---

## 2. Mapa de Arquivos e Responsabilidades

### 2.1 Arquivos PROTEGIDOS (nunca modificar)

| Arquivo | Função | Motivo da Proteção |
|---------|--------|--------------------|
| `schema/material.v2.schema.json` | Contrato JSON entre gerador e renderizador | Quebrar o schema quebra todos os materiais existentes |
| `js/curriculo-sp-2027.js` | Registros oficiais do Currículo SP-2027 | Documento homologado pela SEDUC-SP |
| `js/auditar-v2.js` | Motor de auditoria principal | Gerado automaticamente por `tools/*.mjs`; editar somente os tools |

### 2.2 Arquivos do MOTOR (modificar com cautela)

| Arquivo | Função | Risco de Modificação |
|---------|--------|--------------------|
| `js/editorial-engine.js` | Geração dos pares de livros; `buildPairedBooks()` | Alto — qualquer bug afeta toda exportação |
| `js/pedagogical-engine.js` | Validação PHC e DUA | Médio — falsos positivos geram achados indevidos |
| `js/mathlab-core.js` | Núcleo da plataforma | Alto — afeta todas as outras funções |
| `tools/*.mjs` | Fontes do `auditar-v2.js` | Médio — modificações requerem rebuild do `auditar-v2.js` |

### 2.3 Arquivos de DADOS (modificar com documentação)

| Arquivo | Função | Observação |
|---------|--------|------------|
| `data/pilotos/*.json` | Pedidos de geração de materiais | Versionar sempre; manter v1 para comparação |
| `data/identidade/paleta.json` | Paleta cromática oficial | Fonte de verdade para outros módulos |

### 2.4 Arquivos NOVOS (este pacote)

| Arquivo | Função |
|---------|--------|
| `js/editorial-prompt.js` | Gerador da seção editorial obrigatória para prompts de IA |
| `js/editorial-audit-ext.js` | Regras de auditoria editorial EDA01–EDA09 + HUM01–HUM05 |
| `tests/editorial-prompt.test.js` | Testes Jest para editorial-prompt.js |
| `tests/editorial-audit-ext.test.js` | Testes Jest para editorial-audit-ext.js |
| `data/pilotos/fracoes-6ano-pedido-v2.json` | Pedido-modelo melhorado |
| `docs/SISTEMA_IDENTIDADE_EDITORIAL.md` | Referência normativa de identidade editorial |

---

## 3. Diagnóstico dos 7 Problemas

### Problema #1 — Palavra "FORMAL" na Identidade Visual

**Achado:** O campo `capa.estilo` continha o valor `"FORMAL"`, que foi interpretado pelo renderizador como parte da identidade gráfica e incorporado ao layout da capa.

**Causa-raiz:** Ausência de lista de palavras proibidas validada automaticamente antes da geração.

**Ponto de intervenção:**
- `editorial-audit-ext.js → verificarPalavrasProibidas()` (EDA08) — detecta e bloqueia exportação
- `editorial-prompt.js → blocoIdentidade()` — instrui a IA a não usar essas palavras
- `data/pilotos/fracoes-6ano-pedido-v2.json` — demonstra valor correto (`mathlab-fracoes-6ano`)

**Status:** ✅ Coberto (EDA08 nível `bloqueante`)

---

### Problema #2 — Símbolo de Certificação Genérico

**Achado:** Campo `capa.selo` recebia valores genéricos não relacionados à identidade MathLab (ex.: símbolos de certificação padrão de editoras terceiras).

**Causa-raiz:** Campo não tinha validação de formato nem documentação clara de uso.

**Ponto de intervenção:**
- `docs/SISTEMA_IDENTIDADE_EDITORIAL.md §6.1` — define que `capa.selo` deve ser vazio para Caderno do Aluno
- `editorial-prompt.js → blocoIdentidade()` — instrui a IA sobre o uso correto do campo `selo`
- `data/pilotos/fracoes-6ano-pedido-v2.json` — `"selo": ""` no Caderno do Aluno

**Status:** ✅ Coberto (documentação + pedido-modelo)

---

### Problema #3 — Páginas com Grande Área em Branco

**Achado:** Diversas páginas do piloto apresentavam até 70% de espaço em branco, especialmente após listas curtas de exercícios.

**Causa-raiz:** Ausência de controle de densidade de conteúdo por página na geração via IA.

**Ponto de intervenção:**
- `editorial-audit-ext.js → verificarOcupacaoPaginas()` (EDA06) — detecta baixa densidade (nível `aviso`)
- `editorial-prompt.js → blocoDiagramacao()` — instrui IA sobre mínimo de 40% de ocupação
- `docs/SISTEMA_IDENTIDADE_EDITORIAL.md §6` — padrão de diagramação

**Limitação:** EDA06 usa heurística de tokens de texto — não é 100% preciso para conteúdo visual (imagens, diagramas). Verificação visual (HUM03) ainda é necessária.

**Status:** ⚠️ Parcialmente coberto (heurística + documentação; requer validação humana HUM03)

---

### Problema #4 — Dados de Auditoria Técnica no Material do Aluno

**Achado:** Fragmentos de JSON, códigos de regra (`QM01`, `R04`) e versões de software (`mathlab-aulas-visuais v2.2`) apareciam no conteúdo do Caderno do Aluno.

**Causa-raiz:** A IA de apoio à produção não tinha instrução explícita para separar conteúdo técnico de conteúdo pedagógico.

**Ponto de intervenção:**
- `editorial-audit-ext.js → verificarAuditoriaNaMaterial()` (EDA07) — detecta e bloqueia exportação
- `editorial-prompt.js → blocoSeparacaoDocumental()` — instrui a IA sobre separação documental
- `docs/SISTEMA_IDENTIDADE_EDITORIAL.md §7` — três documentos distintos com responsabilidades claras

**Status:** ✅ Coberto (EDA07 nível `bloqueante`)

---

### Problema #5 — Inconsistência entre Capa, Sumário e Objetivos

**Achado:** Títulos da capa diferiam do sumário; objetivos curriculares incompletos ou com IDs errados.

**Causa-raiz:** Sem validação de consistência entre campos, e sem lista de IDs de objetivos fornecida ao gerador.

**Ponto de intervenção:**
- `editorial-audit-ext.js → verificarCapaSumario()` (EDA01) e `verificarObjetivosCurriculares()` (EDA02)
- `editorial-prompt.js → blocosCurriculo()` — lista os IDs exatos dos objetivos
- `data/pilotos/fracoes-6ano-pedido-v2.json` — OBJ-004 a OBJ-007 listados com descrições

**Status:** ✅ Coberto (EDA01 `aviso` + EDA02 `bloqueante`)

---

### Problema #6 — Frações e Fórmulas em Formato Inadequado

**Achado:** Frações escritas inline como `3/4` ou `(a+b)/c` em vez de LaTeX vertical.

**Causa-raiz:** Sem instrução explícita sobre formato de fórmulas no prompt de geração.

**Ponto de intervenção:**
- `editorial-audit-ext.js → verificarFormulas()` (EDA04) — detecta heurísticamente (nível `aviso`)
- `editorial-prompt.js → blocoMatematica()` — instrui LaTeX vertical obrigatório
- `docs/SISTEMA_IDENTIDADE_EDITORIAL.md §8` — padrão completo de fórmulas

**Limitação:** EDA04 é heurístico — pode ter falsos negativos em casos complexos. Verificação visual (HUM04) recomendada.

**Status:** ⚠️ Parcialmente coberto (heurística + documentação; requer validação humana HUM04)

---

### Problema #7 — Mistura de Material do Aluno com Documentação Técnica

**Achado:** Gabarito, notas do professor, referências bibliográficas e dados de auditoria misturados com o conteúdo do Caderno do Aluno.

**Causa-raiz:** Sem pipeline claro de separação documental; a IA de apoio gerava tudo em um único documento.

**Ponto de intervenção:**
- `editorial-audit-ext.js → verificarGabarito()` (EDA05) — detecta gabarito no material do aluno (`bloqueante`)
- `editorial-audit-ext.js → verificarAuditoriaNaMaterial()` (EDA07) — detecta termos técnicos (`bloqueante`)
- `editorial-prompt.js → blocoSeparacaoDocumental()` — instrui IA sobre os três documentos distintos
- `docs/SISTEMA_IDENTIDADE_EDITORIAL.md §7` — fluxo de exportação com `buildPairedBooks()`

**Status:** ✅ Coberto (EDA05 + EDA07 nível `bloqueante`)

---

## 4. Cobertura por Achado

| Problema | Auditoria Automática | Documentação | Pedido-Modelo | Nível |
|----------|---------------------|-------------|---------------|-------|
| #1 Logomarca FORMAL | EDA08 ✅ | §5 ✅ | ✅ | `bloqueante` |
| #2 Símbolo genérico | EDA09 parcial | §6.1 ✅ | ✅ | `aviso` |
| #3 Espaço em branco | EDA06 heurístico | §6 + §B ✅ | ✅ | `aviso` + HUM03 |
| #4 Auditoria no aluno | EDA07 ✅ | §7 ✅ | ✅ | `bloqueante` |
| #5 Inconsistência | EDA01+EDA02 ✅ | §6.1+§6.4 ✅ | ✅ | `aviso`+`bloqueante` |
| #6 Fórmulas | EDA04 heurístico | §8 ✅ | ✅ | `aviso` + HUM04 |
| #7 Mistura documental | EDA05+EDA07 ✅ | §7 ✅ | ✅ | `bloqueante` |

**Legenda:** ✅ Cobertura total | Heurístico = cobertura parcial, complementar ao HUM

---

## 5. Verificações Humanas Necessárias (HUM01–HUM05)

As regras a seguir NÃO podem ser automatizadas e requerem revisão humana antes de cada exportação:

| ID | Verificação | Quando fazer |
|----|-------------|-------------|
| HUM01 | Consistência visual da paleta nas imagens e diagramas | Em cada export |
| HUM02 | Adequação pedagógica (PHC aplicada de forma substantiva, não decorativa) | Em cada nova aula |
| HUM03 | Ocupação visual real de páginas (incluindo imagens e espaços gráficos) | Em cada export |
| HUM04 | Legibilidade e correção matemática dos passos de resolução | Em cada exercício resolvido |
| HUM05 | Verificação de identidade do personagem Prof. Alê (óculos, camisa, traço) | Quando Prof. Alê aparece |

---

## 6. Próximos Passos Recomendados

1. **Instalar os módulos** `editorial-prompt.js` e `editorial-audit-ext.js` em `<repo>/js/`
2. **Integrar `auditarEditorial()`** no pipeline de exportação antes do `buildPairedBooks()`
3. **Usar `gerarSecaoEditorial()`** em todos os prompts enviados a IAs de apoio à produção
4. **Regenerar o piloto** com o pedido-modelo v2 (`fracoes-6ano-pedido-v2.json`)
5. **Executar as verificações HUM01–HUM05** antes do export final

---

*Diagnóstico gerado como parte do pacote de melhoria editorial — Fase 1.*  
*Referência interna: `mathlab-melhoria-editorial v1.0.0`*
