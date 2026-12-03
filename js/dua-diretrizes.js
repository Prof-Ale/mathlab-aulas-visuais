/* MathLab Aulas Visuais: referência estruturada das Diretrizes do DUA 3.0 (CAST).
   Fonte: MEYER, Anne; ROSE, David H.; GORDON, David (ed.). Desenho Universal para a Aprendizagem:
   princípios, estrutura e prática. 3. ed. Fundação Santillana, 2026 (tradução do Instituto Rodrigo Mendes),
   Figura 3.1 "Diretrizes do DUA do CAST", p. 63. Terminologia da tradução brasileira.
   Os nomes abaixo são os dos pontos de verificação; conferir contra o livro antes de citar em material publicado.
   Sem dependências. Navegador e Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MathLabDUA = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const PRINCIPIOS = {
    representacao: { nome: 'Representação', diretrizes: [1, 2, 3] },
    acaoExpressao: { nome: 'Ação e expressão', diretrizes: [4, 5, 6] },
    engajamento: { nome: 'Engajamento', diretrizes: [7, 8, 9] },
  };

  const DIRETRIZES = {
    1: { nome: 'Desenhe opções para a percepção', pontos: { '1.1': 'Apoie oportunidades de personalizar a apresentação de informações', '1.2': 'Apoie múltiplos modos de perceber informações', '1.3': 'Mostre uma diversidade de perspectivas e identidades de modo autêntico' } },
    2: { nome: 'Desenhe opções para a linguagem e os símbolos', pontos: { '2.1': 'Explique vocabulário, símbolos e estruturas linguísticas', '2.2': 'Ofereça suporte à decodificação de textos, notações matemáticas e símbolos', '2.3': 'Cultive a compreensão e o respeito entre idiomas e dialetos', '2.4': 'Aborde vieses no uso da linguagem e dos símbolos', '2.5': 'Ilustre por meio de diversas mídias' } },
    3: { nome: 'Desenhe opções para construir conhecimento', pontos: { '3.1': 'Relacione conhecimentos prévios com novos aprendizados', '3.2': 'Destaque e explore padrões, características essenciais, grandes ideias e relações', '3.3': 'Cultive múltiplas maneiras de conhecer e de criar significado', '3.4': 'Maximize a transferência e a generalização' } },
    4: { nome: 'Desenhe opções para a interação', pontos: { '4.1': 'Varie e respeite os métodos de resposta, navegação e movimento', '4.2': 'Otimize o acesso a materiais acessíveis e a tecnologias e ferramentas assistivas e de acessibilidade' } },
    5: { nome: 'Desenhe opções para a expressão e a comunicação', pontos: { '5.1': 'Utilize diversas mídias para comunicação', '5.2': 'Adote diversas ferramentas para construção, composição e criatividade', '5.3': 'Desenvolva fluências com apoio gradual para prática e desempenho', '5.4': 'Aborde vieses relacionados a modos de expressão e comunicação' } },
    6: { nome: 'Desenhe opções para o desenvolvimento de estratégias', pontos: { '6.1': 'Defina objetivos significativos', '6.2': 'Antecipe e planeje como enfrentar desafios', '6.3': 'Organize informações e recursos', '6.4': 'Aprimore a capacidade de monitorar o progresso', '6.5': 'Desafie práticas excludentes' } },
    7: { nome: 'Desenhe opções para acolher interesses e identidades', pontos: { '7.1': 'Otimize a escolha e a autonomia', '7.2': 'Otimize a relevância, o valor e a autenticidade', '7.3': 'Cultive a alegria e a diversão', '7.4': 'Lide com vieses, ameaças e distrações' } },
    8: { nome: 'Desenhe opções para apoiar o esforço e a persistência', pontos: { '8.1': 'Explique o significado e o objetivo das metas', '8.2': 'Otimize os desafios e o apoio', '8.3': 'Promova a colaboração, a interdependência e a aprendizagem coletiva', '8.4': 'Incentive o senso de pertencimento e a comunidade', '8.5': 'Ofereça feedback orientado para a ação' } },
    9: { nome: 'Desenhe opções para a competência emocional', pontos: { '9.1': 'Reconheça expectativas, crenças e motivações', '9.2': 'Desenvolva a consciência de si mesmo e dos outros', '9.3': 'Promova a reflexão individual e coletiva', '9.4': 'Cultive a empatia e práticas restaurativas' } },
  };

  const PONTOS = Object.create(null);
  Object.keys(PRINCIPIOS).forEach((p) => PRINCIPIOS[p].diretrizes.forEach((d) => {
    Object.keys(DIRETRIZES[d].pontos).forEach((cod) => { PONTOS[cod] = { codigo: cod, diretriz: d, principio: p, nome: DIRETRIZES[d].pontos[cod] }; });
  }));

  const ponto = (cod) => PONTOS[String(cod || '').trim()] || null;
  const principioDe = (cod) => (ponto(cod) ? ponto(cod).principio : '');

  return { PRINCIPIOS, DIRETRIZES, PONTOS, ponto, principioDe };
});
