# Roteiro Etapa 3 — Correção do Renderizador A4 em `js/core.js`
**MathLab Aulas Visuais · Problema 1 do Relatório de Implantação**

> ⚠️ **Arquivo protegido:** `js/core.js` não pode ser modificado sem autorização
> expressa do mantenedor. Este roteiro descreve as intervenções necessárias para
> uma Etapa 3 formal, quando autorizada.

---

## Contexto

O auditor automatizado identificou **4 achados de severidade alta** no renderizador
A4 de `js/core.js`. Esses achados não foram tratados na Etapa 2 (melhorias editoriais)
porque o arquivo está marcado como **PROTEGIDO** na especificação do projeto.

Os achados pertencem às regras editoriais **EDA01–EDA09** e foram gerados pelo módulo
`js/editorial-audit-ext.js` entregue na Etapa 2.

---

## Achados Identificados (4 × Alta Severidade)

### A1 · Paleta de cores não validada (EDA07)

**Localização provável:** função de renderização de cabeçalhos/títulos de seção em `js/core.js`

**Sintoma:** Cores geradas pelo renderizador A4 não passam na validação `EDA07`
(`validarPaletaOficial`). O auditor detecta valores hexadecimais fora da paleta oficial:

| Cor oficial | Uso |
|---|---|
| `#0D2B5B` | Azul Marinho — títulos, bordas principais |
| `#F7B500` | Amarelo Ouro — destaques, ícones |
| `#FFFFFF` | Branco — fundo de páginas |
| `#1A1A1A` | Cinza Grafite — texto corrido |
| `#E8F0F7` | Azul Claro — fundo de boxes |
| `#F5F5F5` | Cinza Claro — fundo de seções alternadas |

**Intervenção:** Mapear todas as constantes de cor em `core.js` e substituí-las
pelas variáveis acima. Criar um objeto `PALETA` local no arquivo para centralizar.

---

### A2 · Palavras proibidas na identidade gráfica (EDA01)

**Localização provável:** templates de seção ou textos de placeholder em `js/core.js`

**Sintoma:** O auditor encontra ocorrências de palavras do conjunto `PALAVRAS_PROIBIDAS_GRAFICA`
nos templates gerados. Palavras como `FORMAL`, `EQUILIBRADO`, `CLÁSSICO`, etc.
não devem aparecer no output visual.

**Intervenção:** Auditar todos os `string` e `template literal` do arquivo.
Substituir por alternativas descritivas do conteúdo pedagógico (ex.: `CONTEÚDO`,
`EXERCÍCIOS`, `OBJETIVOS`).

---

### A3 · Taxa de ocupação de página insuficiente (EDA05 / HUM03)

**Localização provável:** lógica de paginação e distribuição de conteúdo no A4

**Sintoma:** O renderizador gera páginas com ocupação abaixo de 40% quando o
conteúdo de uma seção é curto, em vez de reagrupar ou adicionar espaço intencional
com instrução visual ("Espaço para anotações").

**Intervenção:** Implementar regra de paginação defensiva:
```js
// Pseudocódigo da intervenção
if (ocupacaoEstimada(pagina) < 0.40) {
  adicionarEspacoDeAnotacoes(pagina, 'Espaço para anotações do aluno');
}
```

---

### A4 · Fração em formato inline em contexto de destaque (EDA06 / HUM04)

**Localização provável:** renderizador de elementos matemáticos em `js/core.js`

**Sintoma:** Frações em destaque (fora de texto corrido) são renderizadas como
`3/4` em vez do formato vertical com numerador e denominador empilhados.

**Intervenção:** Detectar contexto de destaque e aplicar renderização vertical:
```js
// Pseudocódigo da intervenção
function renderizarFracao(num, den, contexto) {
  if (contexto === 'destaque' || contexto === 'titulo') {
    return `<span class="fracao-vertical"><sup>${num}</sup><sub>${den}</sub></span>`;
  }
  return `${num}/${den}`; // texto corrido: inline é aceitável
}
```

---

## Pré-requisitos para Etapa 3

Antes de iniciar a Etapa 3, o mantenedor deve:

1. **Criar branch de feature** — nunca alterar `main` diretamente
2. **Fazer backup** de `js/core.js` para `js/core.v2-backup.js`
3. **Executar suite de testes** (`npm test`) — todos devem estar verdes antes da mudança
4. **Revisar contrato `mathlab.material/2`** — nenhuma mudança no schema é permitida
5. **Obter autorização expressa** do Prof. Alê Barbosa

## Critérios de Aceitação da Etapa 3

Após as intervenções, os seguintes critérios devem ser atendidos:

- [ ] `auditarEditorial(material)` retorna 0 achados de severidade alta
- [ ] `npm test` passa 100% (incluindo testes de renderização existentes)
- [ ] `node tools/verificar-catalogo.mjs` não reporta erros
- [ ] A checklist HUM01–HUM05 é preenchida por um professor e aprovada
- [ ] O PR é revisado e aprovado antes do merge

## Estimativa de Esforço

| Tarefa | Horas estimadas |
|---|---|
| A1 — Mapear e substituir constantes de cor | 2–3h |
| A2 — Auditar strings de placeholder | 1–2h |
| A3 — Lógica de ocupação de página | 3–5h |
| A4 — Renderizador de frações | 2–4h |
| Testes e validação | 2–3h |
| **Total** | **10–17h** |

---

*Roteiro gerado em 2026-12-04 · MathLab Aulas Visuais · Etapa 2 → Etapa 3*
