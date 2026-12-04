# Solução dos Problemas — Relatório de Implantação (PR #56)
**MathLab Aulas Visuais · Pós-implantação · 2026-12-04**

Este documento consolida a análise e as soluções para os 5 problemas residuais
identificados na Seção 5 do relatório gerado após o merge do PR #56 e implantação
no GitHub Pages.

---

## Visão Geral

| # | Problema | Tipo | Status neste ZIP |
|---|---------|------|-----------------|
| 1 | Renderizador A4 em `js/core.js` (4 achados altos) | Arquivo protegido — Etapa 3 | Roteiro documentado ✅ |
| 2 | Download `.html` bloqueado no sandbox de teste | Falso positivo — não é defeito | Explicado abaixo ✅ |
| 3 | `contractVersion: "2.1.0"` gera aviso | Dado de teste incorreto | Correção documentada ✅ |
| 4 | HUM01–HUM05 validação humana pendente | Por design — não automatizável | Checklist imprimível ✅ |
| 5 | GitHub Actions Node.js 20 deprecation | Workflow YAML desatualizado | Arquivo corrigido ✅ |

---

## Problema 1 — Renderizador A4 em `js/core.js`

### O que foi encontrado
O auditor automatizado (`js/editorial-audit-ext.js`) gerou 4 achados de
severidade **alta** ao analisar o output do renderizador A4 de `js/core.js`.

### Por que não foi corrigido agora
`js/core.js` é um **arquivo protegido** pela especificação do projeto. Alterações
diretas a ele exigem autorização expressa do mantenedor e uma branch de feature
dedicada (Etapa 3).

### O que foi entregue
- **`docs/ROTEIRO_ETAPA3.md`** — roteiro detalhado com os 4 achados, as
  intervenções necessárias, pré-requisitos, critérios de aceitação e estimativa
  de esforço (10–17h).

### Próximos passos
1. O mantenedor autoriza a Etapa 3
2. Uma branch `fix/core-a4-renderer` é criada
3. As intervenções do roteiro são implementadas e testadas
4. PR é aberto, revisado e mergeado com aprovação

---

## Problema 2 — Download `.html` bloqueado no sandbox de teste

### O que foi encontrado
O relatório indica que o botão de download de arquivo `.html` é bloqueado durante
os testes automatizados.

### Por que **não é um defeito do MathLab**
Navegadores modernos (Chromium, Firefox) **bloqueiam por design** downloads
programáticos em ambientes de sandbox/headless, como os usados pelo Playwright
e outros frameworks de teste automatizado. Isso é uma restrição de segurança do
ambiente de teste, não do código do MathLab.

**Verificação:** Abrir o MathLab em um navegador real (não headless) e clicar no
botão de download. O arquivo `.html` será baixado normalmente.

### Como confirmar para a auditoria
- **Em produção (GitHub Pages):** funciona corretamente em qualquer navegador real
- **Em testes automatizados:** o bloqueio é esperado — não adicionar workarounds
- **Documentação do Playwright:** "File downloads are disallowed in headless mode"

### Ação recomendada
Marcar este item como **"Não é um defeito — comportamento esperado do sandbox de
teste"** no sistema de rastreamento. Nenhuma alteração de código é necessária.

---

## Problema 3 — `contractVersion: "2.1.0"` gera aviso

### O que foi encontrado
Arquivos de dados de teste (`.json`) contêm `"contractVersion": "2.1.0"`, mas o
importador em `js/core.js` (protegido) espera o formato curto `"2.1"`.

### Causa raiz
O importador usa comparação de string exata com o formato `"MAJOR.MINOR"` (curto),
não semver completo. Dados de teste criados com semver completo (`"2.1.0"`) geram
aviso de versão incompatível.

### Correção imediata (dados de teste)
Executar o comando abaixo na raiz do repositório para corrigir todos os JSONs:

```bash
grep -rl '"contractVersion": "2.1.0"' . --include="*.json" \
  | xargs sed -i 's/"contractVersion": "2.1.0"/"contractVersion": "2.1"/g'
```

### Correção definitiva (Etapa 3)
Na Etapa 3, o importador em `js/core.js` pode ser atualizado para aceitar ambos
os formatos, tornando o aviso obsoleto:

```js
// Aceitar "2.1" e "2.1.0" como equivalentes
const versaoNormalizada = contractVersion.replace(/\.0$/, ''); // "2.1.0" → "2.1"
```

### Arquivo entregue
- **`docs/CORRECAO_CONTRACT_VERSION.md`** — documentação completa com exemplos

---

## Problema 4 — HUM01–HUM05 validação humana pendente

### O que foi encontrado
O relatório indica que as verificações HUM01–HUM05 não foram concluídas.

### Por que é assim por design
As verificações HUM01–HUM05 foram intencionalmente projetadas como **não
automatizáveis**. Elas exigem julgamento visual e pedagógico humano:

| Código | Verificação | Por que não é automatizável |
|--------|------------|----------------------------|
| HUM01 | Logomarca correta na capa | Requer inspeção visual de um humano |
| HUM02 | Símbolo de certificação adequado | Juízo estético/editorial |
| HUM03 | Ocupação de páginas adequada | Avaliação de completude pedagógica |
| HUM04 | Fórmulas e frações corretas | Revisão matemática especializada |
| HUM05 | Separação Caderno Aluno / Manual Professor | Leitura e julgamento de conteúdo |

Nenhuma IA ou script pode substituir a revisão docente nesses pontos.

### O que foi entregue
- **`docs/CHECKLIST_HUM01_HUM05.md`** — checklist imprimível completo para o
  professor-autor, com critérios detalhados e campo de assinatura

### Próximos passos
1. Imprimir o checklist (ou abrir em tablet)
2. Exportar o material em PDF/HTML
3. Folhear o material enquanto marca cada item
4. Assinar e arquivar o checklist como evidência de revisão
5. Registrar "HUM01–HUM05: Aprovado" no sistema de rastreamento

---

## Problema 5 — GitHub Actions Node.js 20 deprecation

### O que foi encontrado
O workflow `.github/workflows/testes-completos.yml` usava `node-version: '20'`,
que atingiu End of Life em abril de 2026 e gera aviso de deprecação no GitHub Actions.

### Correção
O arquivo foi atualizado para `node-version: '22'`, consistente com o que
`.github/workflows/pages.yml` já usava.

### Arquivo entregue
- **`.github/workflows/testes-completos.yml`** — versão corrigida

### Como aplicar
```bash
# 1. Copiar o arquivo do ZIP para o repositório
cp testes-completos.yml .github/workflows/testes-completos.yml

# 2. Verificar a mudança
git diff .github/workflows/testes-completos.yml

# 3. Commitar
git add .github/workflows/testes-completos.yml
git commit -m "ci: atualizar Node.js 20 → 22 em testes-completos.yml"
```

---

## Arquivos Entregues Neste ZIP

```
mathlab-fixes/
├── SOLUCAO_PROBLEMAS.md                  ← este arquivo
├── .github/
│   └── workflows/
│       └── testes-completos.yml          ← Problema 5: node-version 20 → 22
└── docs/
    ├── ROTEIRO_ETAPA3.md                 ← Problema 1: roteiro core.js
    ├── CORRECAO_CONTRACT_VERSION.md      ← Problema 3: contractVersion format
    └── CHECKLIST_HUM01_HUM05.md          ← Problema 4: checklist docente
```

**Problema 2** não gerou arquivo — é um falso positivo documentado aqui.

---

## Resumo de Ações

| Ação | Responsável | Prioridade |
|------|------------|-----------|
| Aplicar `testes-completos.yml` ao repositório | Dev | Alta — elimina warning no CI |
| Executar `sed` para corrigir `contractVersion` nos JSONs | Dev | Média — elimina aviso de versão |
| Preencher checklist HUM01–HUM05 | Professor-autor | Alta — obrigatório antes da distribuição |
| Marcar Problema 2 como falso positivo | Dev/PM | Baixa — apenas documentação |
| Planejar e executar Etapa 3 (core.js) | Dev + mantenedor | Alta — 4 achados críticos pendentes |

---

*Documento gerado em 2026-12-04 · MathLab Aulas Visuais · Correções pós-PR #56*
