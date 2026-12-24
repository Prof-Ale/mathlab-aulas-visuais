# Ganchos de aulas dinâmicas

Fase 1 entregue em branch para homologação do Prof. Alê, sem merge.

## O que é

O Gancho de aula transforma o bloco de problematização em abertura estruturada: cena curta, pergunta com decisão, dados concretos, aposta da turma, revelação separada e ponte para o conceito. Não é um novo tipo de bloco. O campo `gancho` mora no bloco `problematizacao` e entra no contrato `mathlab.material/2` como versão menor 2.5, opcional e retrocompatível.

Os três exemplos da Fase 1 são a prova do motor, não o teto do produto. A biblioteca deve crescer com muitos modelos, variantes por faixa etária e público, e revisão do professor em cada leva.

## Campos

Tipo, público, pergunta, cena, dados, opções de aposta, visual com descrição e texto alternativo, fonte dos dados ou marca de dado fictício, revelação, ponte para o conceito, erro alvo, condução do professor, tempo, gamificação opcional, suporte DUA e status.

Status possíveis: rascunho, sugerido e aprovado. Exemplo e gancho importado nascem em rascunho. Quem aprova é o professor, no Editor.

## Saídas

- Slides e PPTX: três momentos. Pergunta e cena, dados e aposta, revelação com visual e ponte para o conceito.
- Apostila do aluno e livro: cena, pergunta, dados, opções, espaço para aposta e justificativa. Revelação, erro alvo e condução não entram.
- Apostila do professor e HTML do material: gancho completo, com revelação e condução.
- Visual gerado localmente em SVG a partir dos parâmetros: gráfico de retas, barra de 100 blocos e desenho quadriculado. Funciona offline, sem API paga. Os números de cada visual são editáveis no Editor, com valores iniciais ao escolher o tipo de visual e validação de número inválido.
- O visual escolhido para o gancho é o ativo da revelação, seja desenho gerado, SVG do bloco ou imagem anexada. Ele só aparece no terceiro momento dos slides e nas saídas do professor, nunca na apostila, no livro ou no Markdown do aluno.

## Como homologar

1. Abra um material no Editor e insira um dos três exemplos de gancho, ou crie um gancho num bloco de problematização.
2. Edite cena, pergunta e dados. Confira a prévia do aluno e a do professor.
3. Ligue e desligue a gamificação. Salve, feche e reabra o material.
4. Gere os slides e confira os três momentos, com a revelação só no terceiro.
5. Gere a apostila do estudante e confirme que a resposta não está impressa ao lado da pergunta.
6. Gere a apostila do professor e o PPTX e confira visual, revelação e ponte para o conceito.
7. Repita no celular e no laptop.

## Cuidados

Dado real exige fonte e data. Dado inventado fica marcado como fictício. Gamificação pontua justificativa e revisão da aposta, não só velocidade, e nunca usa ranking que humilhe quem errou. Na EJA, o contexto é adulto, ligado a trabalho, dinheiro, transporte, saúde e cidadania.
