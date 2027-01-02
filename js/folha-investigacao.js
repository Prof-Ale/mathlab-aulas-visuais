/* Folha de Investigação MathLab: motor puro, offline e determinístico.
   O professor escolhe receita, contexto e parâmetros explícitos; desenho,
   conta, regra, erro e desafio nascem da mesma fonte. Sem rede, sem imagem
   de IA e sem inferir número de texto livre. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MathLabFolhaInvestigacao = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const VERSION = '1.0.0';
  const TEXT_FIELDS = ['pergunta', 'regraBolso', 'erroComum', 'desafio', 'respostaDesafio', 'notaProfessor', 'textoAlternativo'];
  const RECIPE_FIELDS = ['kind', 'version', 'family', 'familyVersion', 'discipline', 'context', 'params', 'texts', 'status'];
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const plain = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  function parseNumero(v) {
    if (typeof v === 'number') return v;
    const s = String(v == null ? '' : v).trim().replace(/\s+/g, '');
    if (!/^-?\d+(?:[.,]\d+)?$/.test(s)) return NaN;
    return Number(s.replace(',', '.'));
  }
  function fmt(n, maxCasas) {
    const casas = maxCasas == null ? 4 : maxCasas;
    const arredondado = Number(Number(n).toFixed(casas));
    let s = arredondado.toFixed(casas).replace(/\.?0+$/, '').replace('.', ',');
    if (s === '-0') s = '0';
    return (Math.abs(Number(n) - arredondado) > 1e-9 ? '≈ ' : '') + s;
  }
  const fmtExato = (n) => fmt(n, 6).replace(/^≈ /, '');

  const CATALOGO = [
    {
      kind: 'geometria-medidas', version: 1, family: 'geometria-medidas', familyVersion: 1,
      discipline: 'matematica', titulo: 'Geometria das medidas',
      descricao: 'Perímetro contorna, área cobre e volume preenche.',
      contexts: [
        { id: 'horta-caixa-dagua', titulo: 'Horta e caixa d’água', params: { comprimento: 8, largura: 12, altura: 2, unidade: 'm' },
          texts: { pergunta: 'Quantos metros de cerca, quantos metros quadrados de plantio e quantos metros cúbicos de água cabem aqui?', regraBolso: 'Perímetro contorna, área cobre, volume preenche.', erroComum: 'Somar comprimento e largura uma vez só e chamar de perímetro.', desafio: 'E se a horta tivesse 6 m por 10 m, qual seria o perímetro e a área?', respostaDesafio: 'Perímetro de 32 m e área de 60 m².', notaProfessor: 'Peça que os alunos passem o dedo no contorno antes de calcular a área.', textoAlternativo: '' } },
        { id: 'quadra-piscina', titulo: 'Quadra e piscina', params: { comprimento: 20, largura: 10, altura: 2, unidade: 'm' },
          texts: { pergunta: 'Qual é o contorno da quadra, a área do piso e o volume da piscina?', regraBolso: 'Contorno usa m, superfície usa m² e espaço usa m³.', erroComum: 'Usar a mesma unidade para perímetro, área e volume.', desafio: 'Se a piscina tivesse 25 m por 10 m e 2 m de profundidade, qual seria o volume?', respostaDesafio: 'Volume de 500 m³.', notaProfessor: 'Compare a fita métrica no contorno com os quadrados que cobrem o piso.', textoAlternativo: '' } },
        { id: 'sala-armario', titulo: 'Sala e armário', params: { comprimento: 300, largura: 200, altura: 80, unidade: 'cm' },
          texts: { pergunta: 'Qual é o contorno, a área da base e o volume deste armário?', regraBolso: 'A unidade muda, a relação continua: contorno, cobertura e preenchimento.', erroComum: 'Esquecer de elevar a unidade ao quadrado ou ao cubo.', desafio: 'Se a altura fosse 100 cm, qual seria o volume?', respostaDesafio: 'Volume de 6.000.000 cm³, ou 6 m³.', notaProfessor: 'Use a troca de cm para m só como leitura, sem esconder a conversão.', textoAlternativo: '' } },
      ],
      params: [
        { id: 'comprimento', rotulo: 'Comprimento', tipo: 'numero', min: 0.1, max: 1000 },
        { id: 'largura', rotulo: 'Largura', tipo: 'numero', min: 0.1, max: 1000 },
        { id: 'altura', rotulo: 'Altura ou profundidade', tipo: 'numero', min: 0.1, max: 1000 },
        { id: 'unidade', rotulo: 'Unidade', tipo: 'escolha', opcoes: ['m', 'cm'] },
      ],
    },
    {
      kind: 'fracoes-porcentagem', version: 1, family: 'barra-partes', familyVersion: 1,
      discipline: 'matematica', titulo: 'Frações e porcentagem',
      descricao: 'Parte de um total, em fração, porcentagem e quantidade.',
      contexts: [
        { id: 'tanque', titulo: 'Tanque ou caixa d’água', params: { numerador: 3, denominador: 4, total: 200, unidade: 'L' },
          texts: { pergunta: 'Se o tanque está com 3/4 da capacidade, quantos litros há e que porcentagem é essa?', regraBolso: 'Fração e porcentagem só fazem sentido dizendo de qual total.', erroComum: 'Achar a porcentagem sem dizer de qual total ela é.', desafio: 'E se fossem 5/8 de 200 L, quantos litros seriam?', respostaDesafio: '125 L, que são 62,5% do total.', notaProfessor: 'Peça primeiro o valor de uma parte igual, depois multiplique pelas partes tomadas.', textoAlternativo: '' } },
        { id: 'receita-culinaria', titulo: 'Receita culinária', params: { numerador: 1, denominador: 2, total: 1, unidade: 'kg' },
          texts: { pergunta: 'A receita pede metade de 1 kg. Quantos quilogramas são e que porcentagem do total é essa?', regraBolso: 'Divida o total em partes iguais antes de tomar as partes.', erroComum: 'Confundir metade de 1 kg com 1,2 kg.', desafio: 'E se fossem 3/4 de 2 kg?', respostaDesafio: '1,5 kg, que são 75% do total.', notaProfessor: 'Relacione a barra com a balança da cozinha e com a leitura em gramas.', textoAlternativo: '' } },
        { id: 'turma', titulo: 'Turma ou grupo', params: { numerador: 2, denominador: 5, total: 30, unidade: 'alunos' },
          texts: { pergunta: 'Dois quintos da turma já entregaram a tarefa. Quantos alunos são e que porcentagem da turma é essa?', regraBolso: 'O denominador reparte a turma; o numerador conta quantas partes foram tomadas.', erroComum: 'Responder 2 alunos, esquecendo que 2 é número de partes, não de alunos.', desafio: 'E se fossem 3/5 de 30 alunos?', respostaDesafio: '18 alunos, que são 60% da turma.', notaProfessor: 'Confira se o total permite resultado inteiro antes de usar contexto de pessoas.', textoAlternativo: '' } },
      ],
      params: [
        { id: 'numerador', rotulo: 'Numerador, partes tomadas', tipo: 'inteiro', min: 0, max: 24 },
        { id: 'denominador', rotulo: 'Denominador, partes iguais', tipo: 'inteiro', min: 1, max: 24 },
        { id: 'total', rotulo: 'Total', tipo: 'numero', min: 0.01, max: 100000 },
        { id: 'unidade', rotulo: 'Unidade do total', tipo: 'texto', maxLength: 12 },
      ],
    },
    {
      kind: 'inteiros-deslocamento', version: 1, family: 'reta-numerica', familyVersion: 1,
      discipline: 'matematica', titulo: 'Inteiros como deslocamento',
      descricao: 'Começo, variação com sinal e chegada na reta numérica.',
      contexts: [
        { id: 'temperatura', titulo: 'Temperatura', params: { inicio: -3, variacao: -5, unidade: '°C' },
          texts: { pergunta: 'Estava -3 °C e a temperatura caiu mais 5 °C. Qual é a temperatura final?', regraBolso: 'Cair é deslocar para a esquerda na reta, mesmo começando abaixo de zero.', erroComum: 'Somar 3 com 5 e perder o sinal do resultado.', desafio: 'Se depois subisse 10 °C, qual seria a temperatura?', respostaDesafio: '2 °C.', notaProfessor: 'Mostre que -3 - 5 e -3 + (-5) descrevem o mesmo deslocamento.', textoAlternativo: '' } },
        { id: 'saldo', titulo: 'Saldo', params: { inicio: 20, variacao: -35, unidade: 'R$' },
          texts: { pergunta: 'O saldo era de R$ 20 e saiu um pagamento de R$ 35. Qual é o saldo final?', regraBolso: 'Saldo negativo é dívida: passou do zero para a esquerda.', erroComum: 'Responder R$ 15 positivo, sem perceber que passou do zero.', desafio: 'Se entrasse um depósito de R$ 50, qual seria o saldo?', respostaDesafio: 'R$ 35 positivo.', notaProfessor: 'Marque o zero como fronteira entre ter e dever.', textoAlternativo: '' } },
        { id: 'andar-altitude', titulo: 'Andar do prédio ou altitude', params: { inicio: 2, variacao: -4, unidade: 'andar' },
          texts: { pergunta: 'Você estava no 2º andar e desceu 4 andares. Em que andar chegou?', regraBolso: 'Descer é variação negativa; o térreo é o zero da reta.', erroComum: 'Parar no térreo e esquecer os andares abaixo dele.', desafio: 'Se subisse 5 andares a partir daí, onde chegaria?', respostaDesafio: 'No 3º andar.', notaProfessor: 'Use o elevador como reta vertical antes de deitar a reta no papel.', textoAlternativo: '' } },
      ],
      params: [
        { id: 'inicio', rotulo: 'Valor inicial', tipo: 'inteiro', min: -50, max: 50 },
        { id: 'variacao', rotulo: 'Variação com sinal', tipo: 'inteiro', min: -50, max: 50 },
        { id: 'unidade', rotulo: 'Unidade', tipo: 'escolha', opcoes: ['°C', 'R$', 'andar', 'm'] },
      ],
    },
  ];

  const porKind = (kind) => CATALOGO.find((r) => r.kind === kind) || null;
  function catalogo() { return clone(CATALOGO); }
  function criar(kind, contextId) {
    const rec = porKind(kind) || CATALOGO[0];
    const ctx = rec.contexts.find((c) => c.id === contextId) || rec.contexts[0];
    return { kind: rec.kind, version: rec.version, family: rec.family, familyVersion: rec.familyVersion,
      discipline: rec.discipline, context: ctx.id, params: clone(ctx.params), texts: clone(ctx.texts), status: 'rascunho' };
  }
  function sugerir(entrada) {
    const s = plain([entrada && entrada.title, entrada && entrada.topic, entrada && entrada.discipline, entrada && entrada.content].filter(Boolean).join(' '));
    const regras = [
      ['fracoes-porcentagem', /fracao|fracoes|porcentagem|percentual/],
      ['inteiros-deslocamento', /inteiro|temperatura|saldo|reta numerica|negativo/],
      ['geometria-medidas', /perimetro|area|volume|geometria|medida/],
    ];
    const achada = regras.find((r) => r[1].test(s));
    return achada ? { kind: achada[0], titulo: porKind(achada[0]).titulo, status: 'sugerido' } : null;
  }

  function validar(recipe) {
    const erros = [];
    const erro = (campo, mensagem) => erros.push({ campo, mensagem });
    if (!recipe || typeof recipe !== 'object' || Array.isArray(recipe)) return [{ campo: 'recipe', mensagem: 'A folha precisa ser um objeto de receita.' }];
    Object.keys(recipe).forEach((k) => { if (!RECIPE_FIELDS.includes(k)) erro(k, 'Campo não previsto na receita: ' + k + '.'); });
    const rec = porKind(recipe.kind);
    if (!rec) { erro('kind', 'Receita fora do catálogo instalado: ' + String(recipe.kind || '(vazia)') + '.'); return erros; }
    if (recipe.version !== rec.version) erro('version', 'Versão da receita não suportada nesta instalação.');
    if (recipe.family !== rec.family) erro('family', 'Família visual incompatível com esta receita.');
    if (recipe.familyVersion !== rec.familyVersion) erro('familyVersion', 'Versão da família visual não suportada nesta instalação.');
    if (recipe.discipline !== rec.discipline) erro('discipline', 'Disciplina incompatível com esta receita.');
    if (!rec.contexts.some((c) => c.id === recipe.context)) erro('context', 'Contexto não aprovado para esta receita.');
    if (!['rascunho', 'aprovado'].includes(recipe.status)) erro('status', 'Status da receita deve ser rascunho ou aprovado.');
    const params = recipe.params && typeof recipe.params === 'object' && !Array.isArray(recipe.params) ? recipe.params : null;
    if (!params) erro('params', 'Parâmetros da folha ausentes.');
    else {
      Object.keys(params).forEach((k) => { if (!rec.params.some((p) => p.id === k)) erro('params.' + k, 'Parâmetro não previsto nesta receita: ' + k + '.'); });
      rec.params.forEach((spec) => {
        const v = params[spec.id];
        if (spec.tipo === 'escolha') {
          if (!spec.opcoes.includes(v)) erro('params.' + spec.id, spec.rotulo + ' deve ser uma das opções aprovadas: ' + spec.opcoes.join(', ') + '.');
        } else if (spec.tipo === 'texto') {
          if (typeof v !== 'string' || !v.trim() || v.trim().length > spec.maxLength || !/^[\p{L}\p{N} °$%./-]+$/u.test(v.trim())) erro('params.' + spec.id, spec.rotulo + ' deve ser texto curto, sem símbolos de código.');
        } else {
          const n = typeof v === 'number' ? v : NaN;
          if (!Number.isFinite(n)) erro('params.' + spec.id, spec.rotulo + ' deve ser número explícito. Use vírgula decimal no editor, por exemplo 2,5.');
          else if (spec.tipo === 'inteiro' && !Number.isInteger(n)) erro('params.' + spec.id, spec.rotulo + ' deve ser número inteiro.');
          else if (n < spec.min || n > spec.max) erro('params.' + spec.id, spec.rotulo + ' deve ficar entre ' + fmtExato(spec.min) + ' e ' + fmtExato(spec.max) + '.');
        }
      });
    }
    const texts = recipe.texts && typeof recipe.texts === 'object' && !Array.isArray(recipe.texts) ? recipe.texts : null;
    if (!texts) erro('texts', 'Textos da folha ausentes.');
    else {
      Object.keys(texts).forEach((k) => { if (!TEXT_FIELDS.includes(k)) erro('texts.' + k, 'Texto não previsto na receita: ' + k + '.'); });
      TEXT_FIELDS.forEach((k) => {
        const v = texts[k];
        if (typeof v !== 'string') erro('texts.' + k, 'Texto da folha deve ser texto editável.');
        else if (v.length > 2000) erro('texts.' + k, 'Texto da folha passou do limite de 2000 caracteres.');
        else if (['pergunta', 'regraBolso', 'erroComum', 'desafio', 'respostaDesafio'].includes(k) && !v.trim()) erro('texts.' + k, 'Preencha este texto antes de revisar a folha.');
      });
    }
    if (params && !erros.length) {
      if (recipe.kind === 'geometria-medidas') {
        const maior = Math.max(params.comprimento, params.largura, params.altura);
        const menor = Math.min(params.comprimento, params.largura, params.altura);
        if (maior / menor > 6) erro('params', 'Proporção extrema demais para leitura: a maior medida não pode passar de 6 vezes a menor nesta folha.');
      }
      if (recipe.kind === 'fracoes-porcentagem') {
        if (params.numerador > params.denominador) erro('params.numerador', 'Nesta fase, a fração deve ser própria ou igual ao inteiro: numerador até o denominador.');
        if (params.context === 'turma' || recipe.context === 'turma') {
          const parte = params.numerador / params.denominador * params.total;
          if (!Number.isInteger(params.total) || !Number.isInteger(parte)) erro('params.total', 'No contexto de turma, total e resultado precisam ser inteiros.');
        }
      }
      if (recipe.kind === 'inteiros-deslocamento') {
        if (params.variacao === 0) erro('params.variacao', 'A variação não pode ser zero: a folha mostra um deslocamento.');
        const fim = params.inicio + params.variacao;
        if (fim < -50 || fim > 50) erro('params.variacao', 'O resultado deve ficar entre -50 e 50 para leitura na reta.');
      }
    }
    return erros;
  }

  function calcular(recipe) {
    const erros = validar(recipe);
    if (erros.length) return { ok: false, erros, resultados: [], passos: [] };
    const p = recipe.params;
    if (recipe.kind === 'geometria-medidas') {
      const per = 2 * (p.comprimento + p.largura), area = p.comprimento * p.largura, vol = area * p.altura;
      return { ok: true, erros: [], resultados: [
        { id: 'perimetro', rotulo: 'Perímetro', valor: per, unidade: p.unidade, texto: fmt(per) + ' ' + p.unidade },
        { id: 'area', rotulo: 'Área', valor: area, unidade: p.unidade + '²', texto: fmt(area) + ' ' + p.unidade + '²' },
        { id: 'volume', rotulo: 'Volume', valor: vol, unidade: p.unidade + '³', texto: fmt(vol) + ' ' + p.unidade + '³' },
      ], passos: [
        { rotulo: 'Perímetro, o contorno', texto: '2 × (' + fmtExato(p.comprimento) + ' + ' + fmtExato(p.largura) + ') = ' + fmt(per) + ' ' + p.unidade },
        { rotulo: 'Área, a cobertura', texto: fmtExato(p.comprimento) + ' × ' + fmtExato(p.largura) + ' = ' + fmt(area) + ' ' + p.unidade + '²' },
        { rotulo: 'Volume, o preenchimento', texto: fmtExato(p.comprimento) + ' × ' + fmtExato(p.largura) + ' × ' + fmtExato(p.altura) + ' = ' + fmt(vol) + ' ' + p.unidade + '³' },
      ] };
    }
    if (recipe.kind === 'fracoes-porcentagem') {
      const parte = p.numerador / p.denominador * p.total;
      const pct = p.numerador / p.denominador * 100;
      const umaParte = p.total / p.denominador;
      return { ok: true, erros: [], resultados: [
        { id: 'parte', rotulo: 'Parte do total', valor: parte, unidade: p.unidade, texto: fmt(parte) + ' ' + p.unidade },
        { id: 'porcentagem', rotulo: 'Porcentagem', valor: pct, unidade: '%', texto: fmt(pct) + '%' },
      ], passos: [
        { rotulo: 'Uma parte igual', texto: fmtExato(p.total) + ' ' + p.unidade + ' ÷ ' + p.denominador + ' = ' + fmt(umaParte) + ' ' + p.unidade },
        { rotulo: 'Partes tomadas', texto: p.numerador + ' × ' + fmt(umaParte) + ' ' + p.unidade + ' = ' + fmt(parte) + ' ' + p.unidade },
        { rotulo: 'Em porcentagem', texto: p.numerador + '/' + p.denominador + ' × 100 = ' + fmt(pct) + '%' },
      ] };
    }
    const fim = p.inicio + p.variacao;
    const sinal = p.variacao > 0 ? '+' : '-';
    return { ok: true, erros: [], resultados: [
      { id: 'resultado', rotulo: 'Valor final', valor: fim, unidade: p.unidade, texto: fmt(fim) + ' ' + p.unidade },
    ], passos: [
      { rotulo: 'Deslocamento na reta', texto: fmtExato(p.inicio) + ' + (' + fmtExato(p.variacao) + ') = ' + fmt(fim) + ' ' + p.unidade },
      { rotulo: 'Leitura do sinal', texto: 'Variação ' + sinal + Math.abs(p.variacao) + ': andar ' + Math.abs(p.variacao) + ' para a ' + (p.variacao > 0 ? 'direita' : 'esquerda') + ' a partir de ' + fmtExato(p.inicio) + '.' },
    ] };
  }

  function textoAlternativo(recipe) {
    if (recipe && recipe.texts && String(recipe.texts.textoAlternativo || '').trim()) return String(recipe.texts.textoAlternativo).trim();
    const calc = calcular(recipe);
    if (!calc.ok) return 'Folha de Investigação aguardando correção dos parâmetros.';
    const p = recipe.params;
    if (recipe.kind === 'geometria-medidas') return 'Retângulo de ' + fmtExato(p.comprimento) + ' por ' + fmtExato(p.largura) + ' ' + p.unidade + ' e caixa com altura de ' + fmtExato(p.altura) + ' ' + p.unidade + '. Perímetro de ' + calc.resultados[0].texto + ', área de ' + calc.resultados[1].texto + ' e volume de ' + calc.resultados[2].texto + '.';
    if (recipe.kind === 'fracoes-porcentagem') return 'Barra dividida em ' + p.denominador + ' partes iguais, com ' + p.numerador + ' de ' + p.denominador + ' partes destacadas por cor, hachura e rótulo. Isso é ' + calc.resultados[0].texto + ' de um total de ' + fmtExato(p.total) + ' ' + p.unidade + ', ou ' + calc.resultados[1].texto + '.';
    return 'Reta numérica com início em ' + fmtExato(p.inicio) + ' ' + p.unidade + ', seta de deslocamento de ' + fmtExato(p.variacao) + ' e chegada em ' + calc.resultados[0].texto + '.';
  }

  function hashPayload(recipe) {
    const r = recipe || {};
    return { motor: VERSION, kind: r.kind || '', version: r.version || 0, family: r.family || '', familyVersion: r.familyVersion || 0,
      discipline: r.discipline || '', context: r.context || '', params: clone(r.params || {}), texts: clone(r.texts || {}), status: r.status || '' };
  }
  function pesoPagina() { return 420; }
  function idSeguro(recipe) {
    const s = JSON.stringify(hashPayload(recipe));
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return 'mlfolha-' + h.toString(16);
  }

  function svgGeometria(recipe, calc, pb) {
    const p = recipe.params;
    const escala = Math.min(250 / p.comprimento, 130 / p.largura);
    const w = Math.max(70, p.comprimento * escala), h = Math.max(45, p.largura * escala);
    const x = 70, y = 62, dx = 62, dy = -34;
    const cor = pb ? '#ffffff' : '#dbeafe', cor2 = pb ? '#eeeeee' : '#fef3c7', tinta = '#14264f';
    return '<rect x="' + x + '" y="' + y + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + cor + '" stroke="' + tinta + '" stroke-width="3"/>'
      + '<path d="M' + x + ' ' + y + ' L' + (x + dx) + ' ' + (y + dy) + ' L' + (x + w + dx) + ' ' + (y + dy) + ' L' + (x + w) + ' ' + y + ' Z" fill="' + cor2 + '" stroke="' + tinta + '" stroke-width="3"/>'
      + '<path d="M' + (x + w) + ' ' + y + ' L' + (x + w + dx) + ' ' + (y + dy) + ' L' + (x + w + dx) + ' ' + (y + h + dy) + ' L' + (x + w) + ' ' + (y + h) + ' Z" fill="' + (pb ? '#dddddd' : '#bbf7d0') + '" stroke="' + tinta + '" stroke-width="3"/>'
      + '<text x="' + (x + w / 2) + '" y="' + (y + h + 24) + '" text-anchor="middle" font-size="16" font-weight="700" fill="' + tinta + '">' + fmtExato(p.comprimento) + ' ' + esc(p.unidade) + '</text>'
      + '<text x="' + (x - 10) + '" y="' + (y + h / 2) + '" text-anchor="end" font-size="16" font-weight="700" fill="' + tinta + '">' + fmtExato(p.largura) + ' ' + esc(p.unidade) + '</text>'
      + '<text x="' + (x + w + dx + 8) + '" y="' + (y + h / 2) + '" font-size="16" font-weight="700" fill="' + tinta + '">altura ' + fmtExato(p.altura) + ' ' + esc(p.unidade) + '</text>'
      + '<text x="320" y="238" text-anchor="middle" font-size="17" font-weight="800" fill="' + tinta + '">Perímetro ' + esc(calc.resultados[0].texto) + ' · Área ' + esc(calc.resultados[1].texto) + ' · Volume ' + esc(calc.resultados[2].texto) + '</text>';
  }
  function svgFracoes(recipe, calc, pb, id) {
    const p = recipe.params, x = 70, y = 82, w = 500, h = 82, cell = w / p.denominador;
    let cells = '<defs><pattern id="' + id + '-hachura" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="' + (pb ? '#ffffff' : '#f7b500') + '"/><line x1="0" y1="0" x2="0" y2="8" stroke="#14264f" stroke-width="2"/></pattern></defs>';
    for (let i = 0; i < p.denominador; i++) {
      cells += '<rect x="' + (x + i * cell).toFixed(1) + '" y="' + y + '" width="' + cell.toFixed(1) + '" height="' + h + '" fill="' + (i < p.numerador ? 'url(#' + id + '-hachura)' : (pb ? '#ffffff' : '#e8f1fa')) + '" stroke="#14264f" stroke-width="2.5"/>'
        + (cell >= 24 ? '<text x="' + (x + i * cell + cell / 2).toFixed(1) + '" y="' + (y + 50) + '" text-anchor="middle" font-size="15" font-weight="800" fill="#14264f">' + (i + 1) + '</text>' : '');
    }
    return cells
      + '<text x="320" y="52" text-anchor="middle" font-size="20" font-weight="800" fill="#14264f">' + p.numerador + '/' + p.denominador + ' de ' + fmtExato(p.total) + ' ' + esc(p.unidade) + '</text>'
      + '<text x="320" y="202" text-anchor="middle" font-size="17" font-weight="800" fill="#14264f">Partes hachuradas: ' + p.numerador + ' de ' + p.denominador + ' · ' + esc(calc.resultados[0].texto) + ' · ' + esc(calc.resultados[1].texto) + '</text>'
      + '<text x="320" y="230" text-anchor="middle" font-size="14" fill="#334155">Cada parte vale ' + fmt(p.total / p.denominador) + ' ' + esc(p.unidade) + '.</text>';
  }
  function svgInteiros(recipe, calc, pb) {
    const p = recipe.params, fim = p.inicio + p.variacao;
    let min = Math.min(p.inicio, fim, 0), max = Math.max(p.inicio, fim, 0);
    const margem = Math.max(2, Math.ceil((max - min) * 0.18));
    min -= margem; max += margem;
    const passo = (max - min) <= 20 ? 1 : (max - min) <= 50 ? 5 : 10;
    const x0 = 62, w = 516, y = 142;
    const X = (v) => x0 + (v - min) / (max - min) * w;
    let ticks = '';
    for (let v = Math.ceil(min / passo) * passo; v <= max; v += passo) {
      ticks += '<line x1="' + X(v).toFixed(1) + '" y1="' + (y - 9) + '" x2="' + X(v).toFixed(1) + '" y2="' + (y + 9) + '" stroke="#14264f" stroke-width="2"/>'
        + '<text x="' + X(v).toFixed(1) + '" y="' + (y + 34) + '" text-anchor="middle" font-size="14" font-weight="' + (v === 0 ? '800' : '600') + '" fill="#14264f">' + v + '</text>';
    }
    const dir = p.variacao > 0 ? 1 : -1;
    return '<text x="320" y="42" text-anchor="middle" font-size="20" font-weight="800" fill="#14264f">Início ' + fmtExato(p.inicio) + ' ' + esc(p.unidade) + ' · variação ' + fmtExato(p.variacao) + ' · chegada ' + esc(calc.resultados[0].texto) + '</text>'
      + '<line x1="' + x0 + '" y1="' + y + '" x2="' + (x0 + w) + '" y2="' + y + '" stroke="#14264f" stroke-width="4"/>'
      + '<path d="M' + (x0 + w - 12) + ' ' + (y - 8) + ' L' + (x0 + w) + ' ' + y + ' L' + (x0 + w - 12) + ' ' + (y + 8) + '" fill="none" stroke="#14264f" stroke-width="3"/>' + ticks
      + '<path d="M' + X(p.inicio).toFixed(1) + ' 92 L' + X(fim).toFixed(1) + ' 92" stroke="' + (pb ? '#000000' : '#c62828') + '" stroke-width="5" stroke-dasharray="8 5"/>'
      + '<path d="M' + (X(fim) - dir * 14).toFixed(1) + ' 82 L' + X(fim).toFixed(1) + ' 92 L' + (X(fim) - dir * 14).toFixed(1) + ' 102" fill="none" stroke="' + (pb ? '#000000' : '#c62828') + '" stroke-width="5"/>'
      + '<circle cx="' + X(p.inicio).toFixed(1) + '" cy="' + y + '" r="9" fill="#ffffff" stroke="#14264f" stroke-width="4"/>'
      + '<circle cx="' + X(fim).toFixed(1) + '" cy="' + y + '" r="10" fill="' + (pb ? '#000000' : '#f7b500') + '" stroke="#14264f" stroke-width="4"/>'
      + '<text x="' + X(p.inicio).toFixed(1) + '" y="72" text-anchor="middle" font-size="15" font-weight="800" fill="#14264f">início ' + fmtExato(p.inicio) + '</text>'
      + '<text x="' + X(fim).toFixed(1) + '" y="72" text-anchor="middle" font-size="15" font-weight="800" fill="#14264f">chegada ' + fmtExato(fim) + '</text>'
      + '<text x="320" y="218" text-anchor="middle" font-size="14" fill="#334155">Esquerda do zero: negativo. Direita do zero: positivo. Seta tracejada: deslocamento.</text>';
  }

  function renderizar(recipe, opcoes) {
    const o = opcoes || {};
    const erros = validar(recipe);
    if (erros.length) return '<section class="mlfolha mlfolha--invalida" role="alert"><h4>Folha de Investigação inválida</h4><ul>' + erros.map((e) => '<li>' + esc(e.mensagem) + '</li>').join('') + '</ul></section>';
    const rec = porKind(recipe.kind), ctx = rec.contexts.find((c) => c.id === recipe.context);
    const calc = calcular(recipe), id = idSeguro(recipe), alt = textoAlternativo(recipe);
    const pb = o.pretoBranco === true, eco = o.economico === true;
    const visual = recipe.kind === 'geometria-medidas' ? svgGeometria(recipe, calc, pb)
      : recipe.kind === 'fracoes-porcentagem' ? svgFracoes(recipe, calc, pb, id) : svgInteiros(recipe, calc, pb);
    const docente = o.perfil === 'docente';
    return '<section class="mlfolha' + (pb ? ' mlfolha--pb' : '') + (eco ? ' mlfolha--eco' : '') + '" data-folha-kind="' + esc(recipe.kind) + '" aria-label="Folha de Investigação: ' + esc(rec.titulo) + '">'
      + '<p class="mlfolha-tag">Folha de Investigação · ' + esc(rec.titulo) + ' · ' + esc(ctx.titulo) + '</p>'
      + '<h4 class="mlfolha-pergunta">' + esc(recipe.texts.pergunta) + '</h4>'
      + '<figure class="mlfolha-visual"><svg viewBox="0 0 640 260" role="img" aria-labelledby="' + id + '-titulo ' + id + '-desc"><title id="' + id + '-titulo">' + esc(rec.titulo) + '</title><desc id="' + id + '-desc">' + esc(alt) + '</desc><rect x="8" y="8" width="624" height="244" rx="16" fill="' + (eco || pb ? '#ffffff' : '#fffefb') + '" stroke="#14264f" stroke-width="3"/>' + visual + '</svg><figcaption>' + esc(alt) + '</figcaption></figure>'
      + '<div class="mlfolha-passos"><h5>Conta em passos</h5><ol>' + calc.passos.map((p) => '<li><strong>' + esc(p.rotulo) + ':</strong> ' + esc(p.texto) + '</li>').join('') + '</ol></div>'
      + '<p class="mlfolha-regra"><strong>Regra de bolso:</strong> ' + esc(recipe.texts.regraBolso) + '</p>'
      + '<p class="mlfolha-erro"><strong>Erro comum:</strong> ' + esc(recipe.texts.erroComum) + '</p>'
      + '<p class="mlfolha-desafio"><strong>Mini desafio:</strong> ' + esc(recipe.texts.desafio) + '</p>'
      + (docente ? '<div class="mlfolha-docente"><p><strong>Resposta do desafio, só para o professor:</strong> ' + esc(recipe.texts.respostaDesafio) + '</p>'
        + (recipe.texts.notaProfessor ? '<p><strong>Nota do professor:</strong> ' + esc(recipe.texts.notaProfessor) + '</p>' : '') + '</div>' : '')
      + '</section>';
  }

  return { VERSION, catalogo, criar, sugerir, validar, calcular, renderizar, textoAlternativo, pesoPagina, hashPayload, parseNumero, fmt };
});
