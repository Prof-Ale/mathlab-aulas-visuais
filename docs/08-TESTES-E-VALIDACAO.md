# 08 — Testes e validação (P2)

## Testes deste pacote

```
node --test tests/curriculum-engine.test.js tests/pedagogical-engine.test.js tests/editorial-engine.test.js tests/quality-engine.test.js tests/traceability.test.js
```

Sem dependências novas: mesmo runner (`node --test`) do `package.json` atual.

## Os 6 testes ignorados (Playwright/Chromium)

`.github/workflows/testes-completos.yml` instala Node + Playwright/Chromium no CI e roda a suíte completa, para que testes de navegador/PDF deixem de ser ignorados por dependência ausente. Localmente: `npx playwright install --with-deps chromium` antes de rodar a suíte que usa navegador.

## Checklist de acessibilidade em uso real (não automatizável por completo)

- [ ] Navegação completa só por teclado (foco visível, ordem lógica, sem armadilha de foco)
- [ ] Leitor de tela: títulos, alt de figuras e tabelas fazem sentido sem ver a página
- [ ] Impressão A4: economia de tinta, contraste, quebras de página dos livros pareados
- [ ] Celular/tablet: leitura e toque nos dois livros exportados
- [ ] EPUB3: navegação por sumário e texto alternativo preservados

Registrar resultado por versão do material (quem testou, quando, em quê) — acessibilidade "validada" sem esse registro é pendência, não fato.

## Gate de exportação

Antes de exportar a coleção: `node tools/auditar-colecao.mjs --final` sem bloqueantes + revisão humana com hash atual em cada capítulo.
