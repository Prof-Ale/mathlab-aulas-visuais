# 04 — PedagogicalEngine

Arquivo: `js/pedagogical-engine.js` · Referencial: Psicologia Histórico-Cultural (mediação, conceito cotidiano → científico, erro como processo de elaboração conceitual).

## DUA 3.0 operacionalizado (deficiência 3)

Objeto obrigatório por atividade (`blocks[].dua`):

```json
{
  "engajamento": "", "representacao": "", "acaoExpressao": "",
  "barreirasPrevistas": [], "apoios": [], "alternativasResposta": [],
  "justificativa": ""
}
```

`validateDUA` não confere só a presença: exige os 3 princípios preenchidos, ≥1 barreira prevista com apoio correspondente e justificativa não vazia. Bloco chamado "acessibilidade" sem esse objeto = pendência.

## Clínica do Erro (deficiência 4)

Quatro componentes obrigatórios (`blocks[].clinicaErro`): `erroObservado`, `hipoteseExplicativa`, `intervencaoMediadora`, `retomada`. `validateClinicaErro` bloqueia se faltar qualquer um. A hipótese deve descrever o raciocínio do estudante, não só "errou a conta".

## Três níveis com critérios (deficiência 5)

| Nível | Critério | Sinais verificáveis |
|---|---|---|
| 1 Apropriação conceitual | reconhecer, compreender, representar, aplicar inicialmente | enunciado pede identificar/representar/aplicar procedimento conhecido |
| 2 Consolidação | resolver problemas, articular conceitos, escolher procedimentos | ≥2 conceitos articulados ou escolha de estratégia |
| 3 Aprofundamento | transferir, investigar, modelar, argumentar, situação não rotineira | contexto novo, justificativa/argumentação exigida |

`validateNiveis` confere o nível declarado contra `criterioNivel` e palavras-âncora do enunciado; divergência = aviso para revisão humana (o motor não reclassifica sozinho).

## Atividade prática de baixo custo (deficiência 6)

Bloco `atividadePratica` com: objetivo matemático, materiais, custo estimado, alternativa com materiais da escola, procedimento, mediação docente, registro das observações e sistematização matemática posterior. Sem sistematização, a experiência não vira conhecimento matemático — por isso é obrigatória.

## API

`validateDUA(atividade)`, `validateClinicaErro(bloco)`, `validateNiveis(atividades)`, `validateAtividadePratica(bloco)`, `auditPedagogical(material)` (agrega tudo por bloco).
