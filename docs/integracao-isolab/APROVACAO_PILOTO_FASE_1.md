# Aprovação técnica do piloto IsoLab x MathLab Aulas Visuais

> **Nota histórica (2026-12-14):** as §§1–7 são o registro de decisão de
> 2026-12-13, preservado como ata; o estado atual está na §8. A Fase 1 foi
> mergeada na `main` pela PR #98 (merge commit `60eb28e`), com catálogo
> IsoLab pinado em **0.12.1**. Referências antigas a branch/base e a
> versões anteriores do IsoLab nas §§1–7 descrevem o momento do registro,
> não o estado vigente.

**Data do registro:** 2026-12-13  
**Responsável pela decisão pedagógica:** Prof. Alê  
**Branch de trabalho (histórico):** `feat/integracao-isolab-v1`  
**Base da branch (histórico):** `main` em `4b5809e821411764b1a8e367a720b748492372f8`  
**Estado atual:** PR #98 mergeada em 2026-12-14 (`60eb28e`), catálogo 0.12.1

## 1. Natureza e alcance deste registro

Este documento formaliza, para a implementação da Fase 1, as decisões fornecidas pelo responsável do projeto nesta conversa. Os arquivos `PLANO_INTEGRACAO_AULAS_VISUAIS_V2.md` e `CANDIDATOS_CENA_OBJETIVO.md` não foram localizados na árvore pública consultada dos repositórios `mathlab-aulas-visuais` e `mathlab-isolab`. Portanto, este registro não afirma que esses arquivos foram lidos ou incorporados integralmente. A implementação deverá tratar este documento como ata de decisão, sujeita a conferência posterior com as fontes originais.

A branch foi criada a partir da `main` e nenhuma alteração foi feita diretamente nela.

## 2. Decisões arquiteturais aprovadas

1. **Planejamento por bimestre:** adotar faixa orientadora de 13 a 18 aulas, sempre com denominador explícito. O planejamento deve registrar formalmente as 28 a 32 aulas originais do Currículo Priorizado, com fonte identificada, evitando omissões silenciosas e fragmentação artificial.
2. **Agrupamento conceitual:** priorizar objeto matemático e progressão cognitiva, com referências a Davydov e Galperin. Códigos BNCC e curriculares permanecem como metadados de rastreabilidade, não como chave primária de clusterização.
3. **Fronteira de metadados:** IsoLab fornece somente dados intrínsecos à cena, como `conceitoChave`, `formulaPrincipal` e `totalPassos`. Mediação dependente de ano, bimestre e turma, como `erroComum`, `perguntaDisparadora` e `suporteDUA`, pertence ao Aulas Visuais.
4. **Histórico de navegação:** `pushState` por troca de cena e `replaceState` por mudança de passo, preservando o retorno à aula que originou a consulta.
5. **Normalização de materiais:** qualquer extensão do contrato `mathlab.material/2.4` deve atualizar explicitamente a whitelist do `normalize()` e testes de round-trip `import -> normalize -> export`, evitando perda silenciosa de `ecossistema` e `questions[].mathlab`.
6. **Identidade curricular:** usar chave composta `(ano, bimestre, objetivoId)` para evitar colisões entre ocorrências de códigos de habilidade em diferentes ciclos.
7. **Desempenho offline:** não embutir os posters do catálogo no bundle principal. Carregar o fallback sob demanda, prioritariamente na exportação do poster para apostila A4 ou slide.

## 3. Aprovação pedagógica dos vínculos do piloto

Os cinco vínculos abaixo são aprovados como seleção curricular inicial, conforme decisão expressa do Prof. Alê em 2026-12-13.

| Cena IsoLab | Objetivo(s) aprovado(s) | Ano / bimestre | Código BNCC | Papel didático |
|---|---|---|---|---|
| `matematica-fracoes` | `OBJ-004`, `OBJ-005` | 6º ano / 2º bimestre | `EF06MA07` | Partição de inteiros, equivalência e comparação na reta numérica. `OBJ-023` fica excluído desta cena por ser falso positivo de área. |
| `matematica-porcentagem` | `OBJ-011` | 6º ano / 4º bimestre | `EF06MA13` | Proporcionalidade e porcentagem sem reduzir o raciocínio a regra de três mecânica. |
| `matematica-porcentagem` | `OBJ-022` | 7º ano / conforme cadastro curricular | A confirmar na base | Vínculo adicional de 7º ano aprovado como objetivo, mas o código BNCC e o bimestre precisam ser confirmados na fonte curricular antes de gerar o registro computável. |
| `matematica-area-perimetro` | `OBJ-023` | 7º ano | `EF07MA32` | Decomposição de figuras e equivalência de áreas. |
| `matematica-area-perimetro` | `OBJ-028` | 8º ano | `EF08MA19` | Continuidade conceitual, respeitando o ciclo escolar e a chave composta. |
| `matematica-media` | `OBJ-030` | 8º ano / 4º bimestre | `EF08MA25` | Leitura de gráficos e tabelas e interpretação da média aritmética. |
| `matematica-mediana-moda` | `OBJ-066` | 3ª série EM / 3º bimestre | `EM13MAT316` | Medidas de tendência central e dispersão. |

### Observação sobre a contagem

A proposta descreve cinco cenas piloto, mas a seleção contém sete associações cena-objetivo, porque porcentagem e área/perímetro têm vínculos em mais de um ano. O registro computável deve preservar cada associação distinta pela chave composta `(ano, bimestre, objetivoId)`.


## 3.1. Matriz computável de associações aprovadas

A conferência com `data/curriculo/curriculo-sp-2027-estrutura.json` identificou oito associações, não sete: além dos vínculos inicialmente listados, `OBJ-005` também pertence à cena de frações. Todos os anos, bimestres e códigos BNCC abaixo foram lidos da base versionada do projeto.

| Cena | Ano | Bimestre | Objetivo | BNCC | Status |
|---|---:|---:|---|---|---|
| `matematica-fracoes` | 6 | 2 | `OBJ-004` | `EF06MA07` | aprovado |
| `matematica-fracoes` | 6 | 2 | `OBJ-005` | `EF06MA07` | aprovado |
| `matematica-porcentagem` | 6 | 4 | `OBJ-011` | `EF06MA13` | aprovado |
| `matematica-porcentagem` | 7 | 4 | `OBJ-022` | `EF07MA17` | aprovado |
| `matematica-area-perimetro` | 7 | 4 | `OBJ-023` | `EF07MA32` | aprovado |
| `matematica-area-perimetro` | 8 | 3 | `OBJ-028` | `EF08MA19` | aprovado |
| `matematica-media` | 8 | 4 | `OBJ-030` | `EF08MA25` | aprovado |
| `matematica-mediana-moda` | 12 | 3 | `OBJ-066` | `EM13MAT316` | aprovado |

A associação `OBJ-022` tem código `EF07MA17` e pertence ao 4º bimestre, conforme o cadastro curricular real. A chave de unicidade é `ano|bimestre|objetivoId`.

### Campos de decisão

Para todos os vínculos aprovados, usar:

- `status: "aprovado"`
- `decididoPor: "Prof. Alê"`
- `decididoEm: "2026-12-13"`

Não criar códigos BNCC, bimestres ou outros dados curriculares ausentes. O caso `OBJ-022` permanece aprovado pedagogicamente, mas com metadados curriculares pendentes de confirmação antes de sincronização automática.

## 4. Objetivos sem cena candidata

A ausência de cena correspondente para os demais objetivos não deve ser tratada como erro de integração. Ela compõe o mapa de prioridades de novos lotes do IsoLab ou de atendimento pela nave-mãe, pelo Motion Lab e pelos módulos de prática do MathLab, conforme evidências disponíveis.

## 5. Estado verificado dos repositórios em 2026-12-13

- Repositório Aulas Visuais: `Prof-Ale/mathlab-aulas-visuais`.
- Branch padrão: `main`.
- Commit base observado: `4b5809e821411764b1a8e367a720b748492372f8`.
- IsoLab: `Prof-Ale/mathlab-isolab`.
- Versão declarada no `package.json` do IsoLab: `0.10.1`.
- Catálogo do IsoLab: 60 cenas.
- No catálogo consultado, as cenas do piloto ainda indicam `curriculum.status = "sem-vinculo-aprovado"` e a mediação está como rascunho ou pendente. Este registro não altera retroativamente os arquivos do IsoLab.

A verificação do catálogo identificou que a versão publicada no repositório é 0.10.1. Qualquer referência anterior à 0.10.0 deve ser entendida como estado histórico, não como versão atual confirmada.

## 6. Plano de implementação autorizado para esta branch

1. Implementar `tools/sincronizar-isolab.mjs` com leitura do catálogo remoto/local, validação de contrato, geração determinística e modo de verificação sem escrita.
2. Atualizar schema `mathlab.material/2.4` e `normalize()` preservando campos do ecossistema.
3. Adicionar testes de round-trip, colisão curricular, integridade de metadados e comportamento sem catálogo disponível.
4. Implementar aba navegável das 60 cenas sem embutir os posters no bundle offline.
5. Implementar histórico de navegação com `pushState` na troca de cena e `replaceState` no avanço ou retorno de passo.
6. Não alterar os 60 módulos do IsoLab nem misturar as 38 cenas de Física no escopo do piloto de Matemática.
7. Executar a suíte de testes existente e os novos testes específicos. Não declarar conclusão sem evidência dos resultados.
8. Abrir PR para revisão. Não fazer merge automático nem publicar em produção nesta etapa.

## 7. Critérios mínimos de aceite

- Round-trip preserva integralmente `ecossistema` e `questions[].mathlab`.
- Chaves curriculares não colidem entre anos ou bimestres.
- A ausência ou falha do catálogo não impede abrir e editar materiais existentes.
- Nenhum poster é carregado em massa no bundle inicial.
- Trocar de cena e usar Voltar restaura a cena de origem; mudar passo não cria entrada redundante no histórico.
- Todos os vínculos curriculares têm rastreabilidade e nenhuma informação ausente é inventada.
- Testes antigos e novos passam, ou falhas são documentadas com causa e impacto.

---
Registro de decisão para implementação isolada. A aprovação pedagógica dos vínculos não substitui a validação técnica e curricular automatizada.

## 8. Fase 1 executada em draft (2026-12-14, autorização do Prof. Alê)

Rebase sobre a `main` pós-homologação MRD+Motion (v1.11.0) e conclusão da
Fase 1 nesta branch draft, sem merge:

- Pin do catálogo atualizado para IsoLab **0.12.1** (60/60
  `conceitoChave`/`formulaPrincipal`).
- `tools/sincronizar-isolab.mjs` determinístico (sem timestamp), dry-run por
  padrão, rejeitando catálogo como fonte de aprovação; `--write` gera o
  módulo congelado `data/integracao/isolab-catalogo.js`, registrado em
  `manifest.json`, `index.html` e standalone. Zero fetch em runtime.
- `ecossistema` com whitelist explícita no `normalize()` e schema 2.4
  estrito: lixo é descartado, vínculo só sobrevive com `status: aprovado` e
  chave composta coerente; nas saídas, só vínculos presentes no registro de
  aprovações da nave-mãe são expostos.
- Saídas write-once de uma unidade didática JSON (`js/isolab.js`): slide HTML
  com botão deep-link `#<id>?passo=N`, apostila A4 com QR SVG offline inline
  (`js/qr-svg.js`, sem dependências) + pergunta disparadora + diagrama
  estático (fallback SVG injetado sob demanda), plano de aula SEDUC-SP com
  BNCC agrupados e justificativa metodológica, roteiro JSON de vídeo curto
  (45–60s) e card de contingência offline sob `file://`/sem rede.
- Física permanece `fora_de_escopo` na base de Matemática, navegável e sem
  rebaixamento; as 60 cenas entram inteiras no catálogo congelado.
- Mediação vinda da sugestão não-oficial do piloto entra marcada
  **rascunho** nas saídas, aguardando revisão editorial do Prof. Alê.

Pendências fora desta etapa: aba visual de navegação das 60 cenas no app,
poster sob demanda na interface e revisão editorial da mediação/plano/vídeo.
