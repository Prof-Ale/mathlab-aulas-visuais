# Plano técnico de evolução 2027 — MathLab Aulas Visuais

## Escopo
Evoluir identidade visual, consistência de interface, contrato de materiais, testes, acessibilidade, build e governança sem interromper os fluxos existentes. A aplicação permanece ferramenta interna do professor.

## Linha de base observada
- package.json declara versão 1.11.0 e mantém suíte extensa via node --test.
- Build standalone: npm run build.
- CI executa npm test e verificação do catálogo.
- Publicação Pages executa build, testes e auditoria de acessibilidade.
- css/styles.css já centraliza tokens, fontes locais e temas.
- docs/CONTRATO_MATERIAL_2.md declara que normalização não deve corrigir em silêncio, mas registra que a implementação ainda é silenciosa. A divergência precisa ser fechada por testes e comportamento observável.
- js/core.js é um módulo muito extenso. Modularização deve ser gradual e condicionada por cobertura, sem reescrita ampla.

## P0 — Integridade do contrato e da entrega
1. Resolver a divergência do normalizador: identificar cada correção, descarte e migração; emitir avisos estruturados e visíveis ao professor.
   Aceite: testes provam que cada normalização relevante produz aviso; nenhum dado é alterado silenciosamente; compatibilidade com exemplos e versões anteriores permanece.
   Evidência: testes unitários, fixtures antes/depois, captura da interface de avisos.
2. Confirmar build reproduzível.
   Aceite: duas execuções limpas de npm run build produzem artefato equivalente; manifesto e versão correspondem ao código.
   Evidência: hashes dos artefatos, logs de build e teste standalone.
3. Preservar gates de CI.
   Aceite: npm test, verificação de catálogo, audit-a11y e build executam em PR e publicação; falha em qualquer gate impede publicação.
   Evidência: execução Actions vinculada ao SHA da PR.

## P1 — Experiência visual e acessibilidade
1. Refinar navegação, cabeçalho, formulários, painéis, tabelas e estados.
   Aceite: responsividade em 360/768/1024/1440 px; sem overflow global; ações primárias consistentes.
   Evidência: capturas em quatro larguras e teste de navegador.
2. Auditoria WCAG 2.2 AA nos fluxos principais.
   Aceite: teclado completo, foco visível, rótulos, mensagens de erro associadas, contraste e reduced motion.
   Evidência: relatório automatizado e roteiro manual documentado.
3. Regressão de temas claro/escuro.
   Aceite: sem combinações ilegíveis em componentes principais.
   Evidência: capturas dos temas em telas-chave.

## P2 — Manutenibilidade e qualidade
1. Mapear responsabilidades de js/core.js e propor extrações pequenas.
   Aceite: cada extração preserva API pública e testes; nenhuma refatoração em lote.
   Evidência: mapa de dependências, cobertura e comparação de testes.
2. Revisar dependências e ações de CI.
   Aceite: dependências diretas e transitivas inventariadas; atualizações justificadas; permissões mínimas; versões de actions revisadas e fixadas quando viável.
   Evidência: npm audit, inventário e diff dos workflows.
3. Consolidar rastreabilidade editorial e pedagógica.
   Aceite: afirmações, fontes, cálculos e revisão humana continuam distinguíveis no contrato e na interface.
   Evidência: fixtures e casos de regressão.

## P3 — Evolução controlada
- Documentar componentes e padrões de interface.
- Reduzir duplicação visual entre módulos.
- Planejar modularização adicional somente após telemetria de testes e mapa de dependências.

## Regra de homologação
Nenhuma PR será considerada pronta apenas por compilar. Exigir testes, acessibilidade, inspeção visual, compatibilidade do contrato e evidências ligadas ao commit. Não fazer merge automático.
