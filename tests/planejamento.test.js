const test = require('node:test');
const assert = require('node:assert');
const P = require('../js/planejamento.js');
const curr = require('../data/curriculo/curriculo-sp-2027-estrutura.json');

const objs = () => P.objetivosDoBimestre(curr, 6, 1);
const objs2B = () => P.objetivosDoBimestre(curr, 6, 2);

test('objetivos do bimestre vêm do currículo versionado', () => {
  const o = objs();
  assert.ok(o.length >= 2);
  o.forEach((x) => { assert.equal(x.ano, 6); assert.ok(x.bimestres.includes(1)); });
});

test('agregação gera apenas indicação de possível agrupamento, nunca equivalência didática automática', () => {
  const g = P.agregar([
    { id: 'A', bnccCodigos: ['EF06MA01'], descricao: 'Comparar e ordenar números naturais na reta numérica', dimensoes: [{ id: 'A1', descricao: 'Comparação' }] },
    { id: 'B', bnccCodigos: ['EF06MA01', 'EF06MA02'], descricao: 'Resolver e calcular operações com valor posicional', preRequisitos: ['A'], dimensoes: [{ id: 'B1', descricao: 'Operações' }] },
    { id: 'C', bnccCodigos: ['EF06MA09'], descricao: 'Calcular fração de uma quantidade' },
  ]);
  assert.equal(g.length, 2);
  const agr = g.find((x) => x.agregado);
  assert.deepEqual(agr.objetivos.sort(), ['A', 'B']);
  assert.equal(agr.tipoIndicacao, 'possivel_agrupamento');
  assert.equal(agr.equivalenciaDidaticaAutomatica, false);
  assert.equal(agr.requerValidacaoDocente, true);
  assert.deepEqual(agr.criteriosAnalise.habilidadesComuns, ['EF06MA01']);
  assert.ok(['alta', 'media', 'baixa'].includes(agr.criteriosAnalise.proximidadeConceitual.nivel));
  assert.equal(agr.criteriosAnalise.procedimentos.procedimentosDistintos, true);
  assert.equal(agr.criteriosAnalise.preRequisitos.registrados.length, 1);
  assert.match(agr.criteriosAnalise.notaDidatica, /Não equivale a equivalência didática automática/);
  const iso = g.find((x) => !x.agregado);
  assert.equal(iso.tipoIndicacao, 'objetivo_isolado');
  assert.equal(iso.equivalenciaDidaticaAutomatica, false);
});

test('mapa das fontes distingue lexical, semântica, inferência e sem evidência, sem confirmar automaticamente, preservando 5 camadas', () => {
  const o = [
    { id: 'X1', descricao: 'Comparar e ordenar frações por equivalência na reta numérica', bnccCodigos: ['EF06MA07'], dimensoes: [{ id: 'D1', descricao: 'Reta numérica' }] },
    { id: 'X2', descricao: 'Classificar polígonos por lados e ângulos', bnccCodigos: ['EF06MA18'], dimensoes: [] },
    { id: 'X3', descricao: 'Estimar probabilidades em experimentos aleatórios', bnccCodigos: ['EF06MA30'], dimensoes: [] },
    { id: 'X4', descricao: 'Interpretar tabelas de dupla entrada', bnccCodigos: ['EF06MA31'], dimensoes: [] },
  ];
  const r = P.mapaFontes(o, [{
    nome: 'Livro A',
    tipo: 'livro_bimestre',
    sumario: [
      'Cap 3 Frações equivalentes e reta numérica', // lexical (>= 2 radicais)
      'Cap 4 Numerador, denominador e partes do inteiro', // semântica (família frações)
      'Cap 5 Polígonos e seus ângulos', // lexical
      'Cap 6 Entrada no clube da escola', // inferência fraca (1 radical isolado: "entrad" em X4)
      'Cap 9 Poesia e rima contemporânea', // sem evidência (foraDoGuia)
    ].join('\n'),
  }]);

  assert.equal(r.confirmadoPeloProfessor, false);
  const oX1 = r.porObjetivo.find((x) => x.objetivoId === 'X1');
  assert.equal(oX1.ocorrencias.some((c) => c.tipoCorrespondencia === 'lexical'), true);
  assert.equal(oX1.ocorrencias.some((c) => c.tipoCorrespondencia === 'semantica'), true);
  assert.equal(oX1.ocorrencias.every((c) => c.confirmadoPeloProfessor === false), true);

  const oX4 = r.porObjetivo.find((x) => x.objetivoId === 'X4');
  assert.equal(oX4.ocorrencias.some((c) => c.tipoCorrespondencia === 'inferencia'), true);
  assert.equal(oX4.confirmadoPeloProfessor, false);

  const oX3 = r.porObjetivo.find((x) => x.objetivoId === 'X3');
  assert.equal(oX3.tipoCorrespondenciaPredominante, 'sem_evidencia');
  assert.deepEqual(r.semFonte, ['X3']);
  assert.equal(r.foraDoGuia.length, 1);

  // Preservação separada das 5 camadas documentais
  const sep = r.separacaoDocumental;
  assert.equal(sep.guiaCurriculoPriorizado.length, 4);
  assert.equal(sep.habilidadesBncc.length, 4);
  assert.equal(sep.conteudoApostila.length, 5);
  assert.ok(sep.complementacoesPropostas.some((c) => c.objetivoId === 'X3' && c.tipo === 'lacuna_sem_evidencia_nas_fontes'));
  assert.ok(sep.complementacoesPropostas.some((c) => c.objetivoId === 'X4' && c.tipo === 'revisao_inferencia_fraca'));
  assert.ok(sep.divergenciasDocumentais.some((d) => d.tipo === 'topico_na_fonte_fora_do_guia'));
  assert.ok(sep.divergenciasDocumentais.some((d) => d.tipo === 'objetivo_do_guia_ausente_nas_fontes' && d.objetivoId === 'X3'));
});

test('pedido ao LLM traz objetivos, contrato, DUA, metodologias, proíbe invenção e usa o mesmo limite automático', () => {
  const o = objs();
  const capAuto = P.limiteAulas(o, '');
  const t = P.buildPlanoRequest({ ano: 6, bimestre: 1, objetivos: o, fontes: [{ nome: 'Livro do bimestre', tipo: 'livro_bimestre' }], maxAulas: '', minutosPorAula: 50, versaoCurricular: 'curriculo.sp.matematica.2027.v1.0' });
  assert.ok(t.includes(P.SCHEMA) && t.includes('OBJ-0') && /Singapura/.test(t) && /Japão/.test(t) && /DUA|Desenho Universal/.test(t) && /Livro do bimestre/.test(t));
  assert.ok(t.includes('no máximo ' + capAuto + ' aulas de 50 minutos'));
  assert.ok(/Não invente/.test(t) && /verificado/.test(t));
  assert.ok(!/ — /.test(t), 'sem travessão longo no pedido');
});

function planoOk(o, min = 50) {
  return {
    schema: P.SCHEMA, ano: 6, bimestre: 1, minutosPorAula: min, lacunas: [],
    metodologias: [{ id: 'M1', pais: 'Singapura', nome: 'CPA', descricao: 'x', referencias: [{ autores: 'Autor', titulo: 'T', ano: '2020' }], verificado: true }],
    aulas: [{
      numero: 1,
      titulo: 'Aula 1',
      objetivos: o.map((x) => x.id),
      bnccCodigos: Array.from(new Set(o.flatMap((x) => x.bnccCodigos || []))),
      metodologias: ['M1'],
      dua: { engajamento: 'a', representacao: 'b', acaoExpressao: 'c' },
      avaliacaoFormativa: 'f',
      fusao: { justificativa: 'mesma progressão conceitual' },
    }],
  };
}

test('Achado 1 (PR 76): valida códigos BNCC de cada aula contra os objetivos efetivamente vinculados', () => {
  const o = objs2B();
  assert.ok(o.length >= 2);
  const bom = P.validarPlano(planoOk(o), { objetivos: o, maxAulas: 6, minutosPorAula: 50 });
  assert.equal(bom.ok, true, bom.bloqueantes.join('|'));

  // 1a. bnccCodigos omitido bloqueia
  const semBncc = planoOk(o);
  delete semBncc.aulas[0].bnccCodigos;
  const rSem = P.validarPlano(semBncc, { objetivos: o, minutosPorAula: 50 });
  assert.equal(rSem.ok, false);
  assert.ok(rSem.bloqueantes.some((x) => /faltam os códigos BNCC/.test(x)));

  // 1b. Código BNCC inventado bloqueia
  const inventado = planoOk(o);
  inventado.aulas[0].bnccCodigos.push('EF06MA99');
  const rInv = P.validarPlano(inventado, { objetivos: o, minutosPorAula: 50 });
  assert.equal(rInv.ok, false);
  assert.ok(rInv.bloqueantes.some((x) => /EF06MA99/.test(x)));

  // 1c. Objetivos válidos com código BNCC incompatível (código de outro objetivo do mesmo bimestre)
  const objA = o[0];
  const objB = o.find((x) => (x.bnccCodigos || []).some((c) => !(objA.bnccCodigos || []).includes(c)));
  assert.ok(objB, 'existem dois objetivos no 2º bimestre com códigos BNCC diferentes');
  const codDeB = objB.bnccCodigos.find((c) => !(objA.bnccCodigos || []).includes(c));
  const incomp = planoOk(o);
  incomp.aulas = [
    { ...incomp.aulas[0], numero: 1, objetivos: [objA.id], bnccCodigos: [codDeB] },
    { ...incomp.aulas[0], numero: 2, objetivos: o.slice(1).map((x) => x.id), bnccCodigos: Array.from(new Set(o.slice(1).flatMap((x) => x.bnccCodigos || []))) },
  ];
  const rInc = P.validarPlano(incomp, { objetivos: o, minutosPorAula: 50 });
  assert.equal(rInc.ok, false);
  assert.ok(rInc.bloqueantes.some((x) => x.includes(codDeB) && /não corresponde aos objetivos vinculados/.test(x)));
});

test('Achado 2 (PR 76): limite automático de aulas é aplicado na validação mesmo quando campo opcional fica em branco', () => {
  const o = objs();
  const capAuto = P.limiteAulas(o, '');
  const p = planoOk(o);
  p.aulas = [];
  for (let i = 1; i <= capAuto + 1; i++) {
    p.aulas.push({
      numero: i,
      titulo: 'Aula ' + i,
      objetivos: o.map((x) => x.id),
      bnccCodigos: Array.from(new Set(o.flatMap((x) => x.bnccCodigos || []))),
      metodologias: ['M1'],
      dua: { engajamento: 'a', representacao: 'b', acaoExpressao: 'c' },
      avaliacaoFormativa: 'f',
      fusao: { justificativa: 'progressão' },
    });
  }
  const r = P.validarPlano(p, { objetivos: o, maxAulas: 0, minutosPorAula: 50 });
  assert.equal(r.ok, false);
  assert.equal(r.resumo.limiteAulas, capAuto);
  assert.ok(r.bloqueantes.some((x) => new RegExp('limite é ' + capAuto).test(x)));
});

test('Achado 3 (PR 76): duração divergente em minutosPorAula ou na aula individual bloqueia', () => {
  const o = objs();
  // Plano com 45 min quando solicitado 50 min
  const p45 = planoOk(o, 45);
  const r45 = P.validarPlano(p45, { objetivos: o, minutosPorAula: 50 });
  assert.equal(r45.ok, false);
  assert.ok(r45.bloqueantes.some((x) => /Duração divergente/.test(x) && /45/.test(x) && /50/.test(x)));

  // Plano sem minutosPorAula positivo
  const pZero = planoOk(o, 0);
  const rZero = P.validarPlano(pZero, { objetivos: o, minutosPorAula: 50 });
  assert.equal(rZero.ok, false);
  assert.ok(rZero.bloqueantes.some((x) => /minutosPorAula/.test(x)));

  // Aula individual com duração divergente
  const pAula = planoOk(o, 50);
  pAula.aulas[0].minutos = 90;
  const rAula = P.validarPlano(pAula, { objetivos: o, minutosPorAula: 50 });
  assert.equal(rAula.ok, false);
  assert.ok(rAula.bloqueantes.some((x) => /90 min diverge/.test(x)));
});

test('validação: respostas malformadas, objetivo fora, sem referência e avisos de verificação', () => {
  const o = objs();
  assert.equal(P.validarPlano(null, { objetivos: o }).ok, false);
  assert.equal(P.validarPlano([], { objetivos: o }).ok, false);
  const pMal = planoOk(o);
  pMal.aulas = [null, 'invalido'];
  const rMal = P.validarPlano(pMal, { objetivos: o, minutosPorAula: 50 });
  assert.equal(rMal.ok, false);
  assert.ok(rMal.bloqueantes.some((x) => /malformado/.test(x)));

  const p2 = planoOk(o); p2.aulas[0].objetivos = o.slice(1).map((x) => x.id);
  p2.aulas[0].bnccCodigos = Array.from(new Set(o.slice(1).flatMap((x) => x.bnccCodigos || [])));
  assert.ok(P.validarPlano(p2, { objetivos: o, minutosPorAula: 50 }).bloqueantes.some((x) => /não aparece em nenhuma aula/.test(x)));

  const p3 = planoOk(o); p3.aulas[0].objetivos.push('OBJ-999');
  assert.ok(P.validarPlano(p3, { objetivos: o, minutosPorAula: 50 }).bloqueantes.some((x) => /OBJ-999/.test(x)));

  const p4 = planoOk(o); p4.metodologias[0].referencias = [];
  assert.ok(P.validarPlano(p4, { objetivos: o, minutosPorAula: 50 }).bloqueantes.some((x) => /não tem referência/.test(x)));

  const p5 = planoOk(o); p5.metodologias[0].verificado = false;
  const v5 = P.validarPlano(p5, { objetivos: o, minutosPorAula: 50 });
  assert.equal(v5.ok, true); assert.ok(v5.avisos.some((x) => /não foi marcada como verificada/.test(x)));
});

test('parsePlano aceita cerca de código e rejeita texto sem JSON ou JSON não-objeto', () => {
  assert.equal(P.parsePlano('```json\n{"schema":"x"}\n```').ok, true);
  assert.equal(P.parsePlano('sem json').ok, false);
  assert.equal(P.parsePlano('[1, 2, 3]').ok, false);
  assert.equal(P.parsePlano('{"quebrado":').ok, false);
});

test('cruzarObjetivosComMrd: caso obrigatório 6º ano 4º bimestre evidencia divergência de sequência e nunca conclui por volume', () => {
  const objs4Bim = [
    { id: 'OBJ-011', ano: 6, bimestre: 4, descricao: 'Resolver problemas envolvendo porcentagem.', bnccCodigos: ['EF06MA13'] },
    { id: 'OBJ-012', ano: 6, bimestre: 4, descricao: 'Classificar polígonos quanto aos lados e ângulos.', bnccCodigos: ['EF06MA18'] },
    { id: 'OBJ-013', ano: 6, bimestre: 4, descricao: 'Identificar e planificar figuras geométricas espaciais.', bnccCodigos: ['EF06MA17'] },
    { id: 'OBJ-099', ano: 6, bimestre: 4, descricao: 'Estatística e probabilidade no cotidiano.', bnccCodigos: ['EF06MA99'] },
  ];
  const mrdRefsSinteticas = [
    { title: 'Coleção Didática Vol. 2', volume: 'Volume 2', sectionTitle: 'Polígonos, triângulos e quadriláteros', pages: { start: 22, end: 28 }, bimestreDeclarado: 2, declaredSkills: ['EF06MA18'] },
    { title: 'Coleção Didática Vol. 3', volume: 'Volume 3', sectionTitle: 'Problemas envolvendo porcentagem', pages: { start: 22, end: 28 }, bimestreDeclarado: 3, declaredSkills: ['EF06MA13'] },
    { title: 'Coleção Didática Vol. 4', volume: 'Volume 4', sectionTitle: 'Figuras geométricas espaciais', pages: { start: 2, end: 8 }, bimestreDeclarado: 4, declaredSkills: ['EF06MA17'] },
    { title: 'Coleção Didática Vol. 1', volume: 'Volume 1', sectionTitle: 'Sistema de numeração decimal', pages: null, bimestreDeclarado: null, declaredSkills: [] },
  ];
  const cr = P.cruzarObjetivosComMrd(objs4Bim, mrdRefsSinteticas, { ano: 6, bimestre: 4 });
  assert.equal(cr.porObjetivo.length, 4);

  const r13 = cr.porObjetivo.find((x) => x.codigoObjetivo === 'OBJ-013');
  assert.equal(r13.melhorClassificacao, 'documental_por_codigo_declarado');

  const r11 = cr.porObjetivo.find((x) => x.codigoObjetivo === 'OBJ-011');
  const r12 = cr.porObjetivo.find((x) => x.codigoObjetivo === 'OBJ-012');
  assert.equal(r11.melhorClassificacao, 'documental_por_codigo_declarado');
  assert.equal(r12.melhorClassificacao, 'documental_por_codigo_declarado');
  assert.ok(r11.correspondencias.some((x) => x.divergenciaSequencia === true));
  assert.ok(r12.correspondencias.some((x) => x.divergenciaSequencia === true));
  assert.ok(cr.objetivosEmOutroBimestre.some((x) => x.codigoObjetivo === 'OBJ-011' && x.bimestreDeclarado === 3));
  assert.ok(cr.objetivosEmOutroBimestre.some((x) => x.codigoObjetivo === 'OBJ-012' && x.bimestreDeclarado === 2));
  assert.ok(cr.divergenciasSequencia.length >= 2);

  const r99 = cr.porObjetivo.find((x) => x.codigoObjetivo === 'OBJ-099');
  assert.equal(r99.melhorClassificacao, 'inconclusivo');
  assert.equal(cr.objetivosSemSecao.length, 1);
  assert.equal(cr.secoesSemObjetivo.length, 1);
  assert.ok(cr.metadadosAusentes.length >= 2);
});

test('buildPlanoRequest inclui referências MRD, classificação e trata inconclusivo sem confirmar', () => {
  const objs = [
    { id: 'OBJ-013', ano: 6, bimestre: 4, descricao: 'Figuras geométricas espaciais', bnccCodigos: ['EF06MA17'] },
    { id: 'OBJ-099', ano: 6, bimestre: 4, descricao: 'Tópico sem correspondência', bnccCodigos: ['EF06MA99'] },
  ];
  const refs = [
    { title: 'Livro Sintético', volume: 'Volume 4', sectionTitle: 'Figuras geométricas espaciais', pages: { start: 2, end: 8 }, bimestreDeclarado: 4, declaredSkills: ['EF06MA17'] },
  ];
  const cr = P.cruzarObjetivosComMrd(objs, refs, { ano: 6, bimestre: 4 });
  const req = P.buildPlanoRequest({ ano: 6, bimestre: 4, objetivos: objs, mrdReferencias: refs, cruzamentoMrd: cr });
  assert.match(req, /REFERÊNCIAS SELECIONADAS NA BIBLIOTECA MRD/);
  assert.match(req, /Figuras geométricas espaciais/);
  assert.match(req, /Documental por código BNCC declarado \(validação pedagógica pendente\)/);
  assert.match(req, /LACUNAS SEM SEÇÃO NA MRD.*OBJ-099/);

  const rast = P.gerarRastreabilidadePlano({
    aulas: [{ numero: 1, titulo: 'Sólidos', objetivos: ['OBJ-013'], bnccCodigos: ['EF06MA17'] }]
  }, cr, refs);
  assert.equal(rast.schema, 'mathlab.rastreabilidade-plano/1');
  assert.equal(rast.aulas[0].origens[0].classificacaoEpistemologica, 'documental_por_codigo_declarado');
  assert.equal(rast.aulas[0].origens[0].paginas, 'p. 2 a 8');
});

test('portão editorial bloqueia fila antes de aprovação e gera pedidos por unidade após aprovação com satélites e rastreabilidade', () => {
  const objs = [{ id: 'OBJ-013', ano: 6, bimestre: 4, descricao: 'Figuras geométricas espaciais', bnccCodigos: ['EF06MA17'] }];
  const refs = [{ title: 'Livro Didático Vol. 4', volume: 'Volume 4', sectionTitle: 'Figuras geométricas espaciais', pages: { start: 2, end: 8 }, bimestreDeclarado: 4, declaredSkills: ['EF06MA17'] }];
  const plano = {
    schema: P.SCHEMA, ano: 6, bimestre: 4, minutosPorAula: 50,
    metodologias: [{ id: 'M1', pais: 'Singapura', nome: 'CPA', referencias: [{ autores: 'A', titulo: 'T', ano: '2020' }], verificado: true }],
    aulas: [
      { numero: 1, unidade: 'Unidade 1 - Sólidos', titulo: 'Planificações', objetivos: ['OBJ-013'], bnccCodigos: ['EF06MA17'], metodologias: ['M1'], dua: { engajamento: 'a', representacao: 'b', acaoExpressao: 'c' }, avaliacaoFormativa: 'sim' }
    ],
    lacunas: []
  };
  const ed = P.criarEstadoEditorialPlano(plano);
  assert.equal(P.gerarFilaProducao(ed).ok, false);

  const reprov = P.aprovarPlanoEditorial(ed, { plano, aprovadoPor: '' });
  assert.equal(reprov.ok, false);

  const cr = P.cruzarObjetivosComMrd(objs, refs, { ano: 6, bimestre: 4 });
  const aprov = P.aprovarPlanoEditorial(ed, {
    plano,
    aprovadoPor: 'Prof. Alessandro',
    ano: 6,
    bimestre: 4,
    versaoCurricular: '2027-v1',
    objetivos: objs,
    mrdVersion: '2026-12-14',
    mrdHash: 'sha256-abc',
    mrdReferencias: refs,
    cruzamentoMrd: cr
  });
  assert.equal(aprov.ok, true);
  assert.equal(aprov.estado.status, 'aprovado');
  assert.ok(aprov.estado.snapshotAprovado && Object.isFrozen(aprov.estado.snapshotAprovado));

  const fg = P.gerarFilaProducao(aprov.estado, {
    contextoAtual: {
      ano: 6, bimestre: 4, versaoCurricular: '2027-v1', objetivos: objs,
      mrdVersion: '2026-12-14', mrdHash: 'sha256-abc', mrdReferencias: refs, minutosPorAula: 50
    },
    incluirVideoCurto: true,
    motionDisponivel: true,
    isolabVinculos: [{ sceneId: 'cena-demo', objetivoId: 'OBJ-013', status: 'aprovado' }]
  });
  assert.equal(fg.ok, true);
  assert.equal(fg.fila.schema, 'mathlab.fila-producao/1');
  assert.equal(fg.fila.totalPedidos, 4);
  assert.equal(fg.fila.pedidos[0].unidade, 'Unidade 1 - Sólidos');
  assert.deepEqual(fg.fila.pedidos[0].objetivosCurriculares, ['OBJ-013']);
  assert.equal(fg.fila.pedidos[0].referenciasMrdAprovadas[0].obra, 'Livro Didático Vol. 4');
  assert.equal(fg.fila.pedidos[0].satelites.motionLab.habilitado, true);
  assert.equal(fg.fila.pedidos[0].satelites.isolab.vinculosAprovados[0].sceneId, 'cena-demo');

  const upd = P.atualizarEstadoPedido(fg.fila, fg.fila.pedidos[0].id, 'em_producao');
  assert.equal(upd.ok, true);
  assert.equal(upd.fila.pedidos[0].status, 'em_producao');

  const json = P.exportarFilaProducaoJson(upd.fila);
  assert.equal(json.rastreabilidade.schema, 'mathlab.rastreabilidade-plano/1');
});

test('Correção 2: invalidação automática por alteração de ano, bimestre, MRD, currículo, fontes ou hash adulterado', () => {
  const objs = [{ id: 'OBJ-013', ano: 6, bimestre: 4, descricao: 'Figuras geométricas espaciais', bnccCodigos: ['EF06MA17'] }];
  const refs = [{ workId: 'W1', title: 'Livro Vol. 4', volume: 'Volume 4', sectionTitle: 'Figuras geométricas espaciais', pages: { start: 2, end: 8 }, bimestreDeclarado: 4, declaredSkills: ['EF06MA17'] }];
  const plano = {
    schema: P.SCHEMA, ano: 6, bimestre: 4, minutosPorAula: 50,
    metodologias: [{ id: 'M1', pais: 'Singapura', nome: 'CPA', referencias: [{ autores: 'A', titulo: 'T', ano: '2020' }], verificado: true }],
    aulas: [{ numero: 1, unidade: 'U1', titulo: 'Planificações', objetivos: ['OBJ-013'], bnccCodigos: ['EF06MA17'], metodologias: ['M1'], dua: { engajamento: 'a', representacao: 'b', acaoExpressao: 'c' }, avaliacaoFormativa: 'sim' }],
    lacunas: []
  };
  const baseCtx = { ano: 6, bimestre: 4, versaoCurricular: '2027-v1', objetivos: objs, mrdVersion: 'v1', mrdHash: 'sha256-1', mrdReferencias: refs, fontes: [{ id: 'F1', tipo: 'guia_sp_2027', nome: 'Guia' }], minutosPorAula: 50 };
  const cr = P.cruzarObjetivosComMrd(objs, refs, { ano: 6, bimestre: 4 });
  const aprov = P.aprovarPlanoEditorial(P.criarEstadoEditorialPlano(plano), Object.assign({}, baseCtx, { plano, aprovadoPor: 'Prof. Alessandro', cruzamentoMrd: cr }));
  assert.equal(aprov.ok, true);

  for (const mutCtx of [
    Object.assign({}, baseCtx, { ano: 7 }),
    Object.assign({}, baseCtx, { bimestre: 3 }),
    Object.assign({}, baseCtx, { versaoCurricular: '2027-v2' }),
    Object.assign({}, baseCtx, { mrdVersion: 'v2' }),
    Object.assign({}, baseCtx, { mrdReferencias: [] }),
    Object.assign({}, baseCtx, { fontes: [{ id: 'F1', tipo: 'guia_sp_2027', nome: 'Guia Alterado' }] })
  ]) {
    const chk = P.verificarValidadeSnapshotEditorial(aprov.estado, mutCtx);
    assert.equal(chk.valid, false);
    assert.equal(chk.invalidated, true);
    const bloqueio = P.gerarFilaProducao(aprov.estado, { contextoAtual: mutCtx });
    assert.equal(bloqueio.ok, false);
  }

  // Hash divergente bloqueia geração da fila
  const adulterado = Object.assign({}, aprov.estado, { hashAprovado: 'pln-0000000000000000' });
  assert.equal(P.gerarFilaProducao(adulterado, { contextoAtual: baseCtx }).ok, false);

  // Edição do plano após aprovação invalida
  const editado = P.editarPlanoEditorial(aprov.estado, Object.assign({}, plano, { minutosPorAula: 45 }), 'Ajuste');
  assert.equal(editado.status, 'rascunho');
  assert.equal(P.gerarFilaProducao(editado, { contextoAtual: baseCtx }).ok, false);
});

test('Correção 5: rastreabilidade nunca atribui referência MRD sem evidência e mantém campos nulos', () => {
  const plano = { aulas: [{ numero: 1, titulo: 'Aula sem match', objetivos: ['OBJ-999'], bnccCodigos: ['EF06MA99'] }] };
  const refsNaoRelacionadas = [{ workId: 'W-IRR', title: 'Obra Não Relacionada', volume: 'Volume 1', sectionTitle: 'Sistema Decimal', pages: { start: 1, end: 5 }, bimestreDeclarado: 1, declaredSkills: ['EF06MA01'] }];
  const cruzSemMatch = P.cruzarObjetivosComMrd([{ id: 'OBJ-999', descricao: 'Tema diferente', bnccCodigos: ['EF06MA99'] }], refsNaoRelacionadas, { ano: 6, bimestre: 4 });
  const rast = P.gerarRastreabilidadePlano(plano, cruzSemMatch, refsNaoRelacionadas);
  const orig = rast.aulas[0].origens[0];
  assert.equal(orig.obra, null);
  assert.equal(orig.volume, null);
  assert.equal(orig.secao, null);
  assert.equal(orig.paginas, null);
  assert.equal(orig.classificacaoEpistemologica, 'inconclusivo');
  assert.equal(orig.pendenciaConfirmacaoDocente, true);

  const rastSemRef = P.gerarRastreabilidadePlano(plano, null, []);
  assert.equal(rastSemRef.aulas[0].origens[0].obra, null);
  assert.equal(rastSemRef.aulas[0].origens[0].classificacaoEpistemologica, 'ausencia_de_referencia');
});

test('Plano por Unidades integra MRD no pedido, snapshot, invalidação e exportação de rastreabilidade', () => {
  const C = require('../js/core.js');
  const refs = [{ workId: 'W1', title: 'Obra Sintética', volume: 'Volume 4', sectionTitle: 'Figuras espaciais', pages: { start: 2, end: 8 }, declaredSkills: ['EF06MA17'] }];
  const ctx = { ano: 6, bimestre: 4, versaoCurricular: '2027-v1', contextoCompleto: true, objetivos: [{ id: 'OBJ-013', bnccCodigos: ['EF06MA17'] }], mrdVersion: 'v1', mrdHash: 'sha256-1', mrdReferencias: refs };
  const req = C.buildBlueprintRequest(Object.assign({ discipline: 'Matemática', level: '6º ano EF', topic: 'Geometria', duration: '4 aulas' }, ctx));
  assert.match(req, /REFERÊNCIAS SELECIONADAS NA BIBLIOTECA MRD/);
  assert.match(req, /Obra Sintética/);

  const imp = C.importBlueprint(JSON.stringify({
    schema: C.BLUEPRINT_SCHEMA, title: 'Geometria 6o ano', discipline: 'Matemática', level: '6º ano EF', topic: 'Geometria', duration: '4 aulas',
    objectives: ['EF06MA17'],
    units: [{ id: 'u1', title: 'Sólidos', goal: 'Identificar poliedros', blockTypes: ['conceito', 'atividade'], mustCover: ['Planificações'], dependsOn: [] }],
    limitations: []
  }));
  assert.equal(imp.ok, true);
  const aprov = C.approveBlueprint(imp.blueprint, 'Prof. Alessandro', '2026-12-14', ctx);
  assert.equal(aprov.ok, true);
  assert.equal(aprov.blueprint.snapshotAprovado.mrdReferencias.length, 1);

  // Mudança no contexto MRD invalida Plano por Unidades aprovado
  const ctxMudou = Object.assign({}, ctx, { mrdReferencias: [] });
  assert.equal(C.estadoBlueprint(aprov.blueprint, ctxMudou).desatualizado, true);
  assert.equal(C.buildUnitRequest(aprov.blueprint, ctxMudou).ok, false);

  const uReq = C.buildUnitRequest(aprov.blueprint, ctx);
  assert.equal(uReq.ok, true);
  assert.match(uReq.texto, /Obra Sintética/);

  const applied = C.applyUnit(aprov.blueprint, JSON.stringify({
    schema: C.UNIT_SCHEMA, unitId: 'u1',
    blocks: [{ type: 'conceito', title: 'Poliedros', content: 'Faces, vértices e arestas.' }],
    forNextUnit: { terms: ['Poliedro'], notation: [], assumed: [] }, limitations: []
  }), ctx);
  assert.equal(applied.ok, true);
  assert.equal(applied.blueprint.material.meta.mrdReferences[0].workId, 'W1');
  const rastBp = C.exportarRastreabilidadeBlueprint(applied.blueprint);
  assert.equal(rastBp.schema, 'mathlab.rastreabilidade-blueprint/1');
  assert.equal(rastBp.mrdReferences[0].workId, 'W1');
});

test('Achado A: snapshot do Plano por Unidades invalida em alterações de metadados, ordem, hash, ano/bimestre e adulteração', () => {
  const C = require('../js/core.js');
  const refA = { workId: 'W1', title: 'Obra A', volume: 'Volume 4', sectionTitle: 'Sec A', pages: { start: 2, end: 8 }, bimestreDeclarado: 4, declaredSkills: ['EF06MA17'] };
  const refB = { workId: 'W2', title: 'Obra B', volume: 'Volume 4', sectionTitle: 'Sec B', pages: { start: 10, end: 15 }, bimestreDeclarado: 4, declaredSkills: ['EF06MA18'] };
  const ctx = {
    ano: 6, bimestre: 4, versaoCurricular: '2027-v1', contextoCompleto: true,
    objetivos: [{ id: 'OBJ-013', bnccCodigos: ['EF06MA17'] }],
    mrdVersion: 'v1', mrdHash: 'sha256-' + 'a'.repeat(64), mrdHashAlgorithm: 'SHA-256', mrdIsCryptographic: true,
    mrdReferencias: [refA, refB], configuracoes: { interiorStyle: 'editorial', duration: '4 aulas' }
  };
  const imp = C.importBlueprint(JSON.stringify({
    schema: C.BLUEPRINT_SCHEMA, title: 'Geometria 6o ano', discipline: 'Matemática', level: '6º ano EF', topic: 'Geometria', duration: '4 aulas',
    objectives: ['EF06MA17'],
    units: [{ id: 'u1', title: 'Sólidos', goal: 'Identificar poliedros', blockTypes: ['conceito'], mustCover: ['Faces'], dependsOn: [] }],
    limitations: []
  }));
  const aprov = C.approveBlueprint(imp.blueprint, 'Prof. Alessandro', '2026-12-14', ctx);
  assert.equal(aprov.ok, true);
  assert.equal(aprov.blueprint.snapshotAprovado.ano, 6);
  assert.equal(aprov.blueprint.snapshotAprovado.bimestre, 4);
  assert.match(aprov.blueprint.snapshotAprovado.hashAlgorithm, /FNV-1a-64/);
  assert.ok(Object.isFrozen(aprov.blueprint.snapshotAprovado));

  const cloneCtx = () => JSON.parse(JSON.stringify(ctx));
  const mutacoes = [
    (c) => { c.mrdReferencias[0].title = 'Obra A Alterada'; },
    (c) => { c.mrdReferencias[0].sectionTitle = 'Sec A2'; },
    (c) => { c.mrdReferencias[0].volume = 'Volume 3'; },
    (c) => { c.mrdReferencias[0].pages = { start: 3, end: 9 }; },
    (c) => { c.mrdReferencias[0].declaredSkills = ['EF06MA99']; },
    (c) => { c.mrdReferencias = [c.mrdReferencias[1], c.mrdReferencias[0]]; },
    (c) => { c.mrdHash = 'sha256-' + 'b'.repeat(64); },
    (c) => { c.mrdVersion = 'v2'; },
    (c) => { c.ano = 7; },
    (c) => { c.bimestre = 3; },
    (c) => { c.versaoCurricular = '2027-v2'; }
  ];
  for (const mut of mutacoes) {
    const cMut = cloneCtx();
    mut(cMut);
    const st = C.estadoBlueprint(aprov.blueprint, cMut);
    assert.equal(st.aprovado, false);
    assert.equal(st.desatualizado, true);
    assert.equal(C.buildUnitRequest(aprov.blueprint, cMut).ok, false);
  }

  // Adulteração direta do snapshot
  const bpAdul = JSON.parse(JSON.stringify(aprov.blueprint));
  bpAdul.snapshotAprovado.ano = 9;
  const stAdul = C.estadoBlueprint(bpAdul, ctx);
  assert.equal(stAdul.aprovado, false);
  assert.equal(stAdul.adulterado, true);
  assert.equal(C.buildUnitRequest(bpAdul, ctx).ok, false);
});

test('Ressalva 1 e 3: aprovação sem snapshot válido é recusada e contexto curricular incompleto bloqueia aprovação', () => {
  const C = require('../js/core.js');
  const imp = C.importBlueprint(JSON.stringify({
    schema: C.BLUEPRINT_SCHEMA, title: 'Plano Legado', discipline: 'Matemática', level: '6º ano EF', topic: 'Frações', duration: '2 aulas',
    objectives: ['EF06MA07'],
    units: [{ id: 'u1', title: 'Frações', goal: 'Compreender frações', blockTypes: ['conceito'], mustCover: ['Representação'], dependsOn: [] }],
    limitations: []
  }));
  const base = imp.blueprint;

  // Plano legado sem aprovação permanece não aprovado sem atribuição artificial
  const estLegado = C.estadoBlueprint(base);
  assert.equal(estLegado.aprovado, false);
  assert.equal(estLegado.desatualizado, false);

  // Aprovação com snapshot ausente, nulo ou incompleto é inválida e bloqueia unidade
  const ctxSnapTest = { ano: 6, bimestre: 2, versaoCurricular: '2027-v1', objetivos: [{ id: 'OBJ-004', bnccCodigos: ['EF06MA07'] }], contextoCompleto: true };
  const aprovReal = C.approveBlueprint(base, 'Prof. Alessandro', '2026-12-14', ctxSnapTest).blueprint;

  for (const mut of [
    (b) => { delete b.snapshotAprovado; },
    (b) => { b.snapshotAprovado = null; },
    (b) => { b.snapshotAprovado = { schema: 'mathlab.blueprint-snapshot/1' }; },
    (b) => { b.snapshotAprovado.plano.units[0].goal = 'Alterado'; },
    (b) => { b.aprovacao.snapshotHash = 'fnv64-0000000000000000'; }
  ]) {
    const copia = JSON.parse(JSON.stringify(aprovReal));
    mut(copia);
    const est = C.estadoBlueprint(copia, ctxSnapTest);
    assert.equal(est.aprovado, false);
    assert.equal(est.desatualizado, true);
    assert.equal(C.buildUnitRequest(copia, ctxSnapTest).ok, false);
    assert.equal(C.applyUnit(copia, JSON.stringify({ schema: C.UNIT_SCHEMA, unitId: 'u1', blocks: [{ type: 'conceito', title: 'X', content: 'Y' }] }), ctxSnapTest).ok, false);
  }

  // Contexto curricular incompleto (objetivos vazios ou versão ausente) bloqueia aprovação
  const rVazio = C.approveBlueprint(base, 'Prof. Alessandro', '2026-12-14', {
    ano: 6, bimestre: 2, versaoCurricular: '2027-v1', objetivos: [], contextoCompleto: false, contextoMotivo: 'objetivos curriculares vazios'
  });
  assert.equal(rVazio.ok, false);
  assert.match(rVazio.error, /objetivos curriculares vazios/);

  const rSemVersao = C.approveBlueprint(base, 'Prof. Alessandro', '2026-12-14', {
    ano: 6, bimestre: 2, versaoCurricular: null, objetivos: [{ id: 'OBJ-004', bnccCodigos: ['EF06MA07'] }], contextoCompleto: false, contextoMotivo: 'versão curricular ausente'
  });
  assert.equal(rSemVersao.ok, false);
  assert.match(rSemVersao.error, /versão curricular ausente/);

  // Alteração de contexto após aprovação com contexto incompleto invalida
  const estIncomp = C.estadoBlueprint(aprovReal, { contextoCompleto: false, contextoMotivo: 'objetivos curriculares vazios' });
  assert.equal(estIncomp.aprovado, false);
  assert.equal(estIncomp.desatualizado, true);
});

test('Contrato estrito de aprovação curricular: bloqueia contexto omitido, nulo, incompleto e unidades sem contexto', () => {
  const C = require('../js/core.js');
  const imp = C.importBlueprint(JSON.stringify({
    schema: C.BLUEPRINT_SCHEMA, title: 'Contrato Estrito', discipline: 'Matemática', level: '6º ano EF', topic: 'Frações', duration: '2 aulas',
    objectives: ['EF06MA07'],
    units: [{ id: 'u1', title: 'Frações', goal: 'Compreender frações', blockTypes: ['conceito'], mustCover: ['Representação'], dependsOn: [] }],
    limitations: []
  })).blueprint;

  const ctxOk = {
    ano: 6, bimestre: 2, versaoCurricular: '2027-v1', contextoCompleto: true,
    objetivos: [{ id: 'OBJ-004', bnccCodigos: ['EF06MA07'] }]
  };

  // ctxOpts ausente, nulo, contextoCompleto ausente, contextoCompleto falso, ano/bimestre/versao/objetivos invalidos
  const invalidos = [
    undefined,
    null,
    { ano: 6, bimestre: 2, versaoCurricular: '2027-v1', objetivos: [{ id: 'OBJ-004' }] },
    Object.assign({}, ctxOk, { contextoCompleto: false }),
    Object.assign({}, ctxOk, { ano: null }),
    Object.assign({}, ctxOk, { ano: 99 }),
    Object.assign({}, ctxOk, { bimestre: null }),
    Object.assign({}, ctxOk, { bimestre: 5 }),
    Object.assign({}, ctxOk, { versaoCurricular: '' }),
    Object.assign({}, ctxOk, { objetivos: [] })
  ];
  for (const badCtx of invalidos) {
    assert.equal(C.approveBlueprint(imp, 'Prof. Alessandro', '2026-12-14', badCtx).ok, false);
  }

  const bpAprov = C.approveBlueprint(imp, 'Prof. Alessandro', '2026-12-14', ctxOk).blueprint;
  assert.equal(C.estadoBlueprint(bpAprov, ctxOk).aprovado, true);

  // Tentativa de validar, gerar ou aplicar unidade sem contexto ou com contexto alterado falha
  const unitResp = JSON.stringify({ schema: C.UNIT_SCHEMA, unitId: 'u1', blocks: [{ type: 'conceito', title: 'X', content: 'Y' }] });
  assert.equal(C.estadoBlueprint(bpAprov).aprovado, false);
  assert.equal(C.estadoBlueprint(bpAprov, null).aprovado, false);
  assert.equal(C.buildUnitRequest(bpAprov).ok, false);
  assert.equal(C.buildUnitRequest(bpAprov, null).ok, false);
  assert.equal(C.applyUnit(bpAprov, unitResp).ok, false);
  assert.equal(C.applyUnit(bpAprov, unitResp, null).ok, false);
  assert.equal(C.buildUnitRequest(bpAprov, Object.assign({}, ctxOk, { bimestre: 3 })).ok, false);
  assert.equal(C.applyUnit(bpAprov, unitResp, Object.assign({}, ctxOk, { versaoCurricular: '2027-v2' })).ok, false);

  // Tentativa de reutilizar snapshot antigo de outro plano falha
  const imp2 = C.importBlueprint(JSON.stringify({
    schema: C.BLUEPRINT_SCHEMA, id: 'plano-diferente', title: 'Contrato Estrito', discipline: 'Matemática', level: '6º ano EF', topic: 'Frações', duration: '2 aulas',
    objectives: ['EF06MA07'],
    units: [{ id: 'u1', title: 'Frações', goal: 'Compreender frações', blockTypes: ['conceito'], mustCover: ['Representação'], dependsOn: [] }],
    limitations: []
  })).blueprint;
  imp2.aprovacao = JSON.parse(JSON.stringify(bpAprov.aprovacao));
  imp2.snapshotAprovado = JSON.parse(JSON.stringify(bpAprov.snapshotAprovado));
  assert.equal(C.estadoBlueprint(imp2, ctxOk).aprovado, false);
  assert.equal(C.buildUnitRequest(imp2, ctxOk).ok, false);

  // Ressalva 1 residual: snapshot com planId ausente, nulo, vazio ou incompativel deve ser rejeitado
  for (const mutPlanId of [
    (b) => { delete b.snapshotAprovado.planId; },
    (b) => { b.snapshotAprovado.planId = null; },
    (b) => { b.snapshotAprovado.planId = ''; },
    (b) => { b.snapshotAprovado.planId = '   '; },
    (b) => { b.snapshotAprovado.planId = 'outro-plano-id'; }
  ]) {
    const copiaId = JSON.parse(JSON.stringify(bpAprov));
    mutPlanId(copiaId);
    const estId = C.estadoBlueprint(copiaId, ctxOk);
    assert.equal(estId.aprovado, false);
    assert.equal(estId.adulterado, true);
    assert.equal(C.buildUnitRequest(copiaId, ctxOk).ok, false);
    assert.equal(C.applyUnit(copiaId, unitResp, ctxOk).ok, false);
  }
});


test('P0: BNCC declarada gera correspondência documental sem depender do bimestre e separa sequência', () => {
  const objetivo = [{ id: 'OBJ-P0-1', descricao: 'Resolver problemas envolvendo porcentagem.', bnccCodigos: ['EF06MA13'] }];
  const semBimestre = { workId: 'W1', title: 'Obra didática', sectionTitle: 'Porcentagem e resolução de problemas', bimestreDeclarado: null, declaredSkills: ['EF06MA13'] };
  const outroBimestre = { workId: 'W2', title: 'Outra obra', sectionTitle: 'Porcentagem', bimestreDeclarado: 3, declaredSkills: ['EF06MA13'] };
  const r = P.cruzarObjetivosComMrd(objetivo, [semBimestre, outroBimestre], { ano: 6, bimestre: 4 });
  const c = r.porObjetivo[0].correspondencias;
  assert.equal(c.length, 2);
  assert.ok(c.every((x) => x.classificacao === 'documental_por_codigo_declarado'));
  assert.equal(c[0].sequenciaNaoVerificavel, true);
  assert.equal(c[1].divergenciaSequencia, true);
  assert.equal(r.divergenciasSequencia.length, 1);
});

test('P0: título bibliográfico não cria correspondência e exclusões permanecem rastreáveis', () => {
  const objetivos = [{ id: 'OBJ-P0-2', descricao: 'Estatística e probabilidade no cotidiano.', bnccCodigos: ['EF06MA99'] }];
  const ruido = { workId: 'W-RUIDO', title: 'Estatística e probabilidade Matemática 6º ano', sectionTitle: 'Entrada no clube da escola', declaredSkills: ['EF06MA01'], bimestreDeclarado: 1 };
  const r = P.cruzarObjetivosComMrd(objetivos, [ruido], { ano: 6, bimestre: 1 });
  assert.equal(r.porObjetivo[0].melhorClassificacao, 'inconclusivo');
  assert.equal(r.referenciasSemEvidencia.length, 1);
  assert.equal(r.auditoriaReferencias[0].status, 'excluida_com_rastreabilidade');
  assert.equal(r.referenciasSemEvidencia[0].conflitoBncc, true);
});

test('P0: deduplica referências concordantes e sinaliza conflito BNCC sem promover lexical a confirmação', () => {
  const objetivos = [{ id: 'OBJ-P0-3', descricao: 'Resolver problemas envolvendo frações equivalentes.', bnccCodigos: ['EF06MA07'] }];
  const ref = { workId: 'W-FRAC', title: 'Livro', sectionTitle: 'Frações equivalentes e representação de frações', declaredSkills: ['EF06MA08'], bimestreDeclarado: 2 };
  const r = P.cruzarObjetivosComMrd(objetivos, [ref, Object.assign({}, ref)], { ano: 6, bimestre: 2 });
  assert.equal(r.resumoAuditoria.totalReferenciasEntrada, 2);
  assert.equal(r.resumoAuditoria.totalReferenciasUnicas, 1);
  assert.equal(r.referenciasDuplicadas.length, 1);
  const c = r.porObjetivo[0].correspondencias[0];
  assert.equal(c.classificacao, 'parcialmente_sustentada');
  assert.equal(c.conflitoBncc, true);
});

test('P2: referência que sustenta um objetivo e não sustenta outro preserva resultado misto na auditoria', () => {
  const objetivos = [
    { id: 'OBJ-A', descricao: 'Resolver problemas com frações equivalentes.', bnccCodigos: ['EF06MA07'] },
    { id: 'OBJ-B', descricao: 'Identificar prismas e pirâmides espaciais.', bnccCodigos: ['EF06MA17'] }
  ];
  const refMista = {
    workId: 'W-MISTA',
    title: 'Matemática 6º ano',
    volume: 'Volume 2',
    sectionTitle: 'Frações equivalentes',
    pages: { start: 120, end: 140 },
    bimestreDeclarado: 2,
    declaredSkills: ['EF06MA07']
  };
  const r = P.cruzarObjetivosComMrd(objetivos, [refMista], { ano: 6, bimestre: 2 });
  assert.equal(r.porObjetivo[0].melhorClassificacao, 'documental_por_codigo_declarado');
  assert.equal(r.porObjetivo[1].melhorClassificacao, 'inconclusivo');
  assert.equal(r.auditoriaReferencias[0].status, 'considerada_com_evidencia_e_sem_match_para_outros_objetivos');
  assert.deepEqual(r.auditoriaReferencias[0].objetivosComEvidencia, ['OBJ-A']);
  assert.deepEqual(r.auditoriaReferencias[0].objetivosSemEvidencia, ['OBJ-B']);
  assert.equal(r.resumoAuditoria.totalConsideradasComEvidencia, 1);
  assert.equal(r.resumoAuditoria.totalResultadosMistos, 1);
  assert.equal(r.resumoAuditoria.totalExcluidasComRastreabilidade, 0);
  assert.equal(r.referenciasSemEvidencia[0].status, 'sem_evidencia_para_objetivos_especificos');
  assert.deepEqual(r.referenciasSemEvidencia[0].objetivosAvaliados, ['OBJ-B']);
});

test('P0.1/P1.1: documental não é homologação; pendência docente por divergência, conflito e bimestre ausente; alias legado', () => {
  assert.equal(P.normalizarClassificacao('confirmada_por_evidencia'), 'documental_por_codigo_declarado');
  const objs = [{ id: 'OBJ-X', descricao: 'Resolver problemas envolvendo porcentagem.', bnccCodigos: ['EF06MA13'] }];
  const refs = [
    { workId: 'A', title: 'Obra A', volume: 'Volume 3', sectionTitle: 'Porcentagem', pages: { start: 1, end: 5 }, bimestreDeclarado: 3, bimestreOrigem: 'secao', declaredSkills: ['EF06MA13'] },
    { workId: 'B', title: 'Obra B', volume: 'Volume 1', sectionTitle: 'Porcentagem aplicada', pages: { start: 6, end: 9 }, bimestreDeclarado: null, bimestreOrigem: null, declaredSkills: ['EF06MA13'] },
    { workId: 'C', title: 'Obra C', volume: 'Volume 1', sectionTitle: 'Resolver problemas envolvendo porcentagem', pages: { start: 10, end: 12 }, bimestreDeclarado: 1, bimestreOrigem: 'volume_declarado', declaredSkills: ['EF06MA99'] }
  ];
  const cr = P.cruzarObjetivosComMrd(objs, refs, { ano: 6, bimestre: 1 });
  const cs = cr.porObjetivo[0].correspondencias;
  assert.ok(cs.every((c) => c.validacaoPedagogicaPendente === true && c.pendenciaConfirmacaoDocente === true));
  assert.ok(cs[0].motivosPendenciaDocente.some((m) => /divergência de sequência/.test(m)));
  assert.ok(cs.some((c) => c.motivosPendenciaDocente.some((m) => /não declarado\/não verificável/.test(m))));
  assert.ok(cs.some((c) => c.conflitoBncc && c.motivosPendenciaDocente.some((m) => /conflito/.test(m))));
  assert.ok(cs.some((c) => c.bimestreOrigemNormalizada === 'derivado_volume_oficial'));
  const rast = P.gerarRastreabilidadePlano({ aulas: [{ numero: 1, titulo: 'P', objetivos: ['OBJ-X'] }] }, cr, refs);
  assert.ok(rast.aulas[0].origens.every((o) => o.pendenciaConfirmacaoDocente === true && o.motivosPendenciaDocente.length));
  // snapshot antigo com classificação legada e sem flags
  const legado = { porObjetivo: [{ codigoObjetivo: 'OBJ-X', correspondencias: [{ obra: 'Obra A', volume: 'Volume 3', secao: 'Porcentagem', paginas: 'p. 1 a 5', classificacao: 'confirmada_por_evidencia', bimestreDeclarado: 'Não informado', evidencia: 'legado' }] }] };
  const rastLeg = P.gerarRastreabilidadePlano({ aulas: [{ numero: 1, titulo: 'P', objetivos: ['OBJ-X'] }] }, legado, refs);
  assert.equal(rastLeg.aulas[0].origens[0].classificacaoEpistemologica, 'documental_por_codigo_declarado');
  assert.equal(rastLeg.aulas[0].origens[0].classificacaoLegada, 'confirmada_por_evidencia');
  assert.equal(rastLeg.aulas[0].origens[0].pendenciaConfirmacaoDocente, true);
});

test('P1.2: duplicata com BNCC/bimestre divergentes é preservada e sinalizada, não descartada', () => {
  const objs = [{ id: 'OBJ-D', descricao: 'Frações equivalentes.', bnccCodigos: ['EF06MA07'] }];
  const base = { workId: 'W-DUP', title: 'Livro', volume: 'Volume 2', sectionTitle: 'Frações equivalentes', pages: { start: 10, end: 15 } };
  const refs = [
    Object.assign({}, base, { bimestreDeclarado: 2, bimestreOrigem: 'secao', declaredSkills: ['EF06MA07'] }),
    Object.assign({}, base, { bimestreDeclarado: 3, bimestreOrigem: 'secao', declaredSkills: ['EF06MA08'] })
  ];
  const cr = P.cruzarObjetivosComMrd(objs, refs, { ano: 6, bimestre: 2 });
  assert.equal(cr.resumoAuditoria.totalReferenciasUnicas, 2);
  assert.equal(cr.conflitosMetadadosDuplicadas.length, 1);
  assert.deepEqual(cr.conflitosMetadadosDuplicadas[0].camposDivergentes.sort(), ['bimestreDeclarado', 'habilidadesBnccDeclaradas']);
  assert.equal(cr.conflitosMetadadosDuplicadas[0].mantidasAmbas, true);
});

test('P0.2: buildPlanoRequest transmite todas as ressalvas estruturadas e bimestre por referência', () => {
  const objs = [
    { id: 'OBJ-1', descricao: 'Porcentagem.', bnccCodigos: ['EF06MA13'] },
    { id: 'OBJ-2', descricao: 'Tema sem seção.', bnccCodigos: ['EF06MA99'] }
  ];
  const refs = [
    { workId: 'A', title: 'Obra A', volume: 'Volume 3', sectionTitle: 'Porcentagem', pages: { start: 1, end: 5 }, bimestreDeclarado: 3, bimestreOrigem: 'secao', declaredSkills: ['EF06MA13'] },
    { workId: 'B', title: 'Obra B', sectionTitle: 'Assunto avulso sem vínculo', bimestreDeclarado: null, declaredSkills: [] }
  ];
  const cr = P.cruzarObjetivosComMrd(objs, refs, { ano: 6, bimestre: 1 });
  const req = P.buildPlanoRequest({ ano: 6, bimestre: 1, objetivos: objs, mrdReferencias: refs, cruzamentoMrd: cr });
  assert.match(req, /REGRA EPISTEMOLÓGICA OBRIGATÓRIA/);
  assert.match(req, /RESSALVAS DO CRUZAMENTO/);
  assert.match(req, /secoesSemObjetivoCorrespondente/);
  assert.match(req, /Assunto avulso sem vínculo/);
  assert.match(req, /metadadosAusentes/);
  assert.match(req, /correspondenciasParciaisOuInconclusivas/);
  assert.match(req, /Bimestre: 3º bimestre \(origem: declarado na seção\)/);
  assert.match(req, /Bimestre: não declarado \(origem: não verificável/);
  assert.match(req, /SEÇÕES SEM OBJETIVO CORRESPONDENTE/);
  assert.match(req, /METADADOS AUSENTES/);
  assert.doesNotMatch(req, /Confirmada por evidência/);
});

test('cenário equivalente declarado: 6º ano 1º bimestre, 18 referências sintéticas só de metadados', () => {
  // Fixture sintética equivalente (não reproduz acervo real): 18 refs cobrindo
  // documental no bimestre, divergência, bimestre ausente/derivado, parcial com
  // conflito, sem objetivo e metadados ausentes.
  const objs = [
    { id: 'OBJ-001', descricao: 'Números naturais e operações.', bnccCodigos: ['EF06MA01'] },
    { id: 'OBJ-002', descricao: 'Frações e decimais.', bnccCodigos: ['EF06MA07'] },
    { id: 'OBJ-003', descricao: 'Geometria plana.', bnccCodigos: ['EF06MA17'] },
    { id: 'OBJ-004', descricao: 'Objetivo sem seção.', bnccCodigos: ['EF06MA99'] }
  ];
  const refs = [];
  for (let i = 0; i < 10; i++) refs.push({ workId: 'W' + i, title: 'Obra Sintética ' + i, volume: 'Volume 1', sectionTitle: 'Seção documental ' + i, pages: { start: i + 1, end: i + 3 }, bimestreDeclarado: 1, bimestreOrigem: 'secao', declaredSkills: [['EF06MA01'], ['EF06MA07'], ['EF06MA17']][i % 3] });
  refs.push({ workId: 'WDIV', title: 'Obra Divergente', volume: 'Volume 3', sectionTitle: 'Frações depois', pages: { start: 1, end: 2 }, bimestreDeclarado: 3, bimestreOrigem: 'secao', declaredSkills: ['EF06MA07'] });
  refs.push({ workId: 'WSEM', title: 'Obra Sem Bimestre', volume: 'Volume 1', sectionTitle: 'Naturais', pages: { start: 1, end: 2 }, bimestreDeclarado: null, declaredSkills: ['EF06MA01'] });
  refs.push({ workId: 'WDER', title: 'Obra SEDUC Sintética', volume: 'Volume 1', sectionTitle: 'Geometria', pages: { start: 1, end: 2 }, bimestreDeclarado: 1, bimestreOrigem: 'volume_declarado', declaredSkills: ['EF06MA17'] });
  for (let i = 0; i < 5; i++) refs.push({ workId: 'WSO' + i, title: 'Obra Avulsa ' + i, sectionTitle: 'Tópico avulso ' + i, bimestreDeclarado: null, declaredSkills: [] });
  assert.equal(refs.length, 18);
  const cr = P.cruzarObjetivosComMrd(objs, refs, { ano: 6, bimestre: 1 });
  assert.equal(cr.resumoAuditoria.totalReferenciasEntrada, 18);
  assert.equal(cr.secoesSemObjetivo.length, 5);
  assert.ok(cr.metadadosAusentesDetalhes.length >= 5);
  assert.ok(cr.divergenciasSequencia.length >= 1);
  assert.deepEqual(cr.objetivosSemSecao.map((x) => x.codigoObjetivo), ['OBJ-004']);
  const req = P.buildPlanoRequest({ ano: 6, bimestre: 1, objetivos: objs, mrdReferencias: refs, cruzamentoMrd: cr });
  assert.match(req, /derivado do volume oficial SEDUC/);
  assert.match(req, /OBJ-004/);
});

test('revisão PR #105/#106: documental não suprime; validação suprime só a referência exata', () => {
  const objs = [{ id: 'OBJ-V', descricao: 'Porcentagem.', bnccCodigos: ['EF06MA13'] }];
  const noBimestre = [{ workId: 'A', title: 'Obra A', volume: 'Volume 1', sectionTitle: 'Porcentagem', pages: { start: 1, end: 5 }, bimestreDeclarado: 1, bimestreOrigem: 'secao', declaredSkills: ['EF06MA13'] }];
  const outrosVolumes = [{ workId: 'B', title: 'Obra B', volume: 'Volume 3', sectionTitle: 'Porcentagem em outro volume', pages: { start: 6, end: 9 }, bimestreDeclarado: 3, bimestreOrigem: 'secao', declaredSkills: ['EF06MA13'] }];
  const cr = P.cruzarObjetivosComMrd(objs, noBimestre, { ano: 6, bimestre: 1 });
  assert.equal(cr.porObjetivo[0].melhorClassificacao, 'documental_por_codigo_declarado');
  assert.equal(cr.porObjetivo[0].correspondencias[0].validacaoDocenteRegistrada, false);
  assert.deepEqual(P.referenciasComValidacaoDocente(cr), []);
  assert.equal(P.localizarEmOutroVolume(objs, outrosVolumes, 1, P.referenciasComValidacaoDocente(cr)).length, 1);
  // Alias legado e código de objetivo solto (formato antigo) não suprimem nada.
  const legado = { porObjetivo: [{ codigoObjetivo: 'OBJ-V', correspondencias: [{ classificacao: 'confirmada_por_evidencia' }] }] };
  assert.deepEqual(P.referenciasComValidacaoDocente(legado), []);
  assert.equal(P.localizarEmOutroVolume(objs, outrosVolumes, 1, ['OBJ-V']).length, 1);
  // Validar a referência do bimestre NÃO valida o objetivo nem suprime outra referência.
  const crVal = P.cruzarObjetivosComMrd(objs, noBimestre, { ano: 6, bimestre: 1, validacoesDocentes: [{ codigoObjetivo: 'OBJ-V', obra: 'Obra A', volume: 'Volume 1', secao: 'Porcentagem', validadoPor: 'Prof. Teste', justificativa: 'Seção desenvolve o objetivo.' }] });
  assert.equal(crVal.porObjetivo[0].correspondencias[0].validacaoDocenteRegistrada, true);
  assert.equal(P.referenciasComValidacaoDocente(crVal).length, 1);
  assert.equal(P.localizarEmOutroVolume(objs, outrosVolumes, 1, P.referenciasComValidacaoDocente(crVal)).length, 1,
    'outra referência do mesmo objetivo continua buscável');
  // Supressão só no escopo exato: validar a própria referência de outro volume a retira, e só ela.
  const valExata = [{ codigoObjetivo: 'OBJ-V', obra: 'Obra B', volume: 'Volume 3', secao: 'Porcentagem em outro volume' }];
  assert.deepEqual(P.localizarEmOutroVolume(objs, outrosVolumes, 1, valExata), []);
});

test('PR #106 P0: identidade objetivo+obra+volume+seção — colisão entre volumes, revogação, persistência, incompletos', () => {
  const objs = [{ id: 'OBJ-C', descricao: 'Frações equivalentes.', bnccCodigos: ['EF06MA07'] }];
  const mk = (volume, bim) => ({ workId: 'W-' + volume, title: 'Livro do Estudante', volume, sectionTitle: 'Frações equivalentes', pages: { start: 10, end: 15 }, bimestreDeclarado: bim, bimestreOrigem: 'secao', declaredSkills: ['EF06MA07'] });
  const refs = [mk('Volume 2', 2), mk('Volume 3', 3)];
  const id1 = { codigoObjetivo: 'OBJ-C', obra: 'Livro do Estudante', volume: 'Volume 2', secao: 'Frações equivalentes' };
  const id2 = Object.assign({}, id1, { volume: 'Volume 3' });
  // A: validar a 1ª não valida a 2ª (mesma obra/seção, volume diferente).
  const r1 = P.registrarValidacaoDocente([], Object.assign({}, id1, { validadoPor: 'Prof. Teste', justificativa: 'Volume 2 desenvolve o objetivo.' }));
  assert.equal(r1.ok, true);
  let cr = P.cruzarObjetivosComMrd(objs, refs, { ano: 6, bimestre: 2, validacoesDocentes: r1.validacoes });
  let cors = cr.porObjetivo[0].correspondencias;
  assert.equal(cors.find((c) => c.volume === 'Volume 2').validacaoDocenteRegistrada, true);
  assert.equal(cors.find((c) => c.volume === 'Volume 3').validacaoDocenteRegistrada, false);
  assert.equal(cors.find((c) => c.volume === 'Volume 3').validacaoPedagogicaPendente, true);
  // 2ª continua buscável em outro volume; validar a 1ª não a suprime.
  const achados = P.localizarEmOutroVolume(objs, refs, 2, P.referenciasComValidacaoDocente(cr));
  assert.equal(achados.length, 1);
  assert.equal(achados[0].achados[0].volume, 'Volume 3');
  // C: duas validações distintas persistem independentes (round-trip JSON = reload).
  const r2 = P.registrarValidacaoDocente(r1.validacoes, Object.assign({}, id2, { validadoPor: 'Prof. Teste', justificativa: 'Volume 3 também desenvolve, em retomada.' }));
  const persistidas = JSON.parse(JSON.stringify(r2.validacoes));
  assert.equal(persistidas.length, 2);
  cr = P.cruzarObjetivosComMrd(objs, refs, { ano: 6, bimestre: 2, validacoesDocentes: persistidas });
  cors = cr.porObjetivo[0].correspondencias;
  assert.ok(cors.every((c) => c.validacaoDocenteRegistrada === true));
  assert.equal(cors.find((c) => c.volume === 'Volume 2').validacaoDocente.justificativa, 'Volume 2 desenvolve o objetivo.');
  assert.equal(cors.find((c) => c.volume === 'Volume 3').validacaoDocente.justificativa, 'Volume 3 também desenvolve, em retomada.');
  // B: revogar a 1ª restaura pendente só nela; 2ª inalterada; busca volta a considerá-la.
  const aposRevogar = P.revogarValidacaoDocente(persistidas, id1);
  assert.equal(aposRevogar.length, 1);
  assert.equal(aposRevogar[0].volume, 'Volume 3');
  cr = P.cruzarObjetivosComMrd(objs, refs, { ano: 6, bimestre: 2, validacoesDocentes: aposRevogar });
  cors = cr.porObjetivo[0].correspondencias;
  assert.equal(cors.find((c) => c.volume === 'Volume 2').validacaoPedagogicaPendente, true);
  assert.equal(cors.find((c) => c.volume === 'Volume 3').validacaoDocenteRegistrada, true);
  assert.equal(P.localizarEmOutroVolume(objs, refs, 3, P.referenciasComValidacaoDocente(cr)).length, 1,
    'revogada volta a ser achada na busca (Volume 2 fora do 3º bimestre)');
  // Revogar com alvo incompleto (sem volume) não revoga nada.
  assert.equal(P.revogarValidacaoDocente(persistidas, { codigoObjetivo: 'OBJ-C', obra: 'Livro do Estudante', secao: 'Frações equivalentes' }).length, 2);
  // D: incompletos não registram, não validam, não suprimem, não contaminam.
  const incompletos = [
    Object.assign({}, id1, { justificativa: 'sem professor' }),
    Object.assign({}, id1, { validadoPor: 'Prof. Teste' }),
    { codigoObjetivo: 'OBJ-C', obra: 'Livro do Estudante', secao: 'Frações equivalentes', validadoPor: 'Prof. Teste', justificativa: 'sem volume' },
    { codigoObjetivo: 'OBJ-C', volume: 'Volume 2', secao: 'Frações equivalentes', validadoPor: 'Prof. Teste', justificativa: 'sem obra' },
    { codigoObjetivo: 'OBJ-C', obra: 'Livro do Estudante', volume: 'Não informado', secao: 'Frações equivalentes', validadoPor: 'Prof. Teste', justificativa: 'volume placeholder' }
  ];
  incompletos.forEach((inc) => assert.equal(P.registrarValidacaoDocente([], inc).ok, false));
  assert.deepEqual(P.normalizarValidacoesDocentes(incompletos), []);
  const crInc = P.cruzarObjetivosComMrd(objs, refs, { ano: 6, bimestre: 2, validacoesDocentes: incompletos });
  assert.ok(crInc.porObjetivo[0].correspondencias.every((c) => c.validacaoDocenteRegistrada === false));
  assert.equal(P.localizarEmOutroVolume(objs, refs, 2, incompletos).length, 1);
});

test('revisão PR #105 P1.2: ambas as versões da duplicata divergente recebem o mesmo id de conflito', () => {
  const objs = [{ id: 'OBJ-D', descricao: 'Frações equivalentes.', bnccCodigos: ['EF06MA07'] }];
  const base = { workId: 'W-DUP', title: 'Livro', volume: 'Volume 2', sectionTitle: 'Frações equivalentes', pages: { start: 10, end: 15 } };
  const refs = [
    Object.assign({}, base, { bimestreDeclarado: 2, bimestreOrigem: 'secao', declaredSkills: ['EF06MA07'] }),
    Object.assign({}, base, { bimestreDeclarado: 3, bimestreOrigem: 'secao', declaredSkills: ['EF06MA08'] })
  ];
  const cr = P.cruzarObjetivosComMrd(objs, refs, { ano: 6, bimestre: 2 });
  assert.equal(cr.conflitosMetadadosDuplicadas.length, 1);
  const conflitoId = cr.conflitosMetadadosDuplicadas[0].conflitoId;
  assert.ok(conflitoId);
  assert.deepEqual(cr.conflitosMetadadosDuplicadas[0].indicesOriginais, [0, 1]);
  // As duas versões aparecem (correspondência + seção sem objetivo) com o mesmo id.
  const comId = []
    .concat(cr.porObjetivo.flatMap((po) => po.correspondencias))
    .concat(cr.secoesSemObjetivo)
    .filter((x) => x.conflitoMetadadosId === conflitoId);
  assert.equal(comId.length, 2);
  assert.ok(comId.every((x) => x.conflitoMetadados === true && x.conflitoMetadadosIds.includes(conflitoId)));
  // Metadados originais preservados e entrada não mutada.
  assert.deepEqual(refs.map((r) => r.bimestreDeclarado), [2, 3]);
  assert.equal(refs[0].conflitoMetadadosId, undefined);
  // Duplicata concordante continua deduplicada, sem conflito.
  const concordantes = [refs[0], Object.assign({}, refs[0])];
  const cr2 = P.cruzarObjetivosComMrd(objs, concordantes, { ano: 6, bimestre: 2 });
  assert.equal(cr2.resumoAuditoria.totalReferenciasUnicas, 1);
  assert.equal(cr2.conflitosMetadadosDuplicadas.length, 0);
});


test('validação docente: registro exige quem+justificativa, revoga e reflete em rastreabilidade/pedido', () => {
  const objs = [{ id: 'OBJ-V', descricao: 'Porcentagem.', bnccCodigos: ['EF06MA13'] }];
  const refs = [{ workId: 'A', title: 'Obra A', volume: 'Volume 1', sectionTitle: 'Porcentagem', pages: { start: 1, end: 5 }, bimestreDeclarado: 1, bimestreOrigem: 'secao', declaredSkills: ['EF06MA13'] }];
  // Sem justificativa ou sem nome: não registra, continua pendente.
  assert.equal(P.registrarValidacaoDocente([], { codigoObjetivo: 'OBJ-V', obra: 'Obra A', volume: 'Volume 1', secao: 'Porcentagem', validadoPor: 'Prof. Teste', justificativa: '  ' }).ok, false);
  assert.equal(P.registrarValidacaoDocente([], { codigoObjetivo: 'OBJ-V', obra: 'Obra A', volume: 'Volume 1', secao: 'Porcentagem', justificativa: 'ok' }).ok, false);
  // Registro válido + round-trip JSON (persistência local).
  const r = P.registrarValidacaoDocente([], { codigoObjetivo: 'OBJ-V', obra: 'Obra A', volume: 'Volume 1', secao: 'Porcentagem', validadoPor: 'Prof. Teste', justificativa: 'Trabalha porcentagem com exemplos e exercícios.' });
  assert.equal(r.ok, true);
  const persistidas = JSON.parse(JSON.stringify(r.validacoes));
  assert.equal(persistidas[0].validadoPor, 'Prof. Teste');
  assert.ok(persistidas[0].validadoEm);
  const cr = P.cruzarObjetivosComMrd(objs, refs, { ano: 6, bimestre: 1, validacoesDocentes: persistidas });
  const cor = cr.porObjetivo[0].correspondencias[0];
  assert.equal(cor.validacaoDocenteRegistrada, true);
  assert.equal(cor.pendenciaConfirmacaoDocente, false);
  assert.equal(cor.validacaoDocente.justificativa, 'Trabalha porcentagem com exemplos e exercícios.');
  const rast = P.gerarRastreabilidadePlano({ aulas: [{ numero: 1, objetivos: ['OBJ-V'] }] }, cr, refs);
  const origem = rast.aulas[0].origens[0];
  assert.equal(origem.validacaoDocenteRegistrada, true);
  assert.equal(origem.validacaoDocente.validadoPor, 'Prof. Teste');
  assert.equal(origem.volume, 'Volume 1');
  assert.equal(origem.validacaoDocente.volume, 'Volume 1');
  assert.equal(origem.pendenciaConfirmacaoDocente, false);
  const req = P.buildPlanoRequest({ ano: 6, bimestre: 1, objetivos: objs, mrdReferencias: refs, cruzamentoMrd: cr });
  assert.match(req, /validacoesDocentesRegistradas/);
  assert.match(req, /Prof\. Teste/);
  assert.match(req, /"volume": "Volume 1"/);
  assert.match(req, /somente esta referência exata/);
  // Revogar: volta pendente e a busca em outros volumes volta.
  const revogadas = P.revogarValidacaoDocente(persistidas, { codigoObjetivo: 'OBJ-V', obra: 'Obra A', volume: 'Volume 1', secao: 'Porcentagem' });
  assert.deepEqual(revogadas, []);
  const cr2 = P.cruzarObjetivosComMrd(objs, refs, { ano: 6, bimestre: 1, validacoesDocentes: revogadas });
  assert.equal(cr2.porObjetivo[0].correspondencias[0].validacaoPedagogicaPendente, true);
  assert.deepEqual(P.referenciasComValidacaoDocente(cr2), []);
});

test('homologação PR #106: flag legada sem quem/justificativa não valida, não suprime, não vai à IA; hash de contexto muda com validação', () => {
  const objs = [{ id: 'OBJ-L', descricao: 'Frações', bnccCodigos: ['EF06MA07'] }];
  const refs = [{ title: 'Obra A', volume: 'Volume 2', sectionTitle: 'Frações', bimestreDeclarado: 2, declaredSkills: ['EF06MA07'] }];
  // Cruzamento/snapshot legado: flag true, sem validacaoDocente completa.
  const cruzLegado = { porObjetivo: [{ codigoObjetivo: 'OBJ-L', correspondencias: [{ codigoObjetivo: 'OBJ-L', obra: 'Obra A', volume: 'Volume 2', secao: 'Frações', classificacao: 'documental_por_codigo_declarado', validacaoDocenteRegistrada: true }] }] };
  assert.deepEqual(P.referenciasComValidacaoDocente(cruzLegado), []);
  assert.equal(P.localizarEmOutroVolume(objs, refs, 1, P.referenciasComValidacaoDocente(cruzLegado)).length, 1);
  const rast = P.gerarRastreabilidadePlano({ aulas: [{ numero: 1, objetivos: ['OBJ-L'] }] }, cruzLegado, refs);
  assert.equal(rast.aulas[0].origens[0].validacaoDocenteRegistrada, false);
  assert.equal(rast.aulas[0].origens[0].validacaoPedagogicaPendente, true);
  const req = P.buildPlanoRequest({ ano: 6, bimestre: 1, objetivos: objs, mrdReferencias: refs, cruzamentoMrd: cruzLegado });
  assert.doesNotMatch(req, /"validadoPor": null/);
  // Identidade divergente dentro de validacaoDocente também não valida.
  const cruzDivergente = JSON.parse(JSON.stringify(cruzLegado));
  cruzDivergente.porObjetivo[0].correspondencias[0].validacaoDocente = { codigoObjetivo: 'OBJ-L', obra: 'Obra A', volume: 'Volume 3', secao: 'Frações', validadoPor: 'Prof. Teste', justificativa: 'Ok.' };
  assert.deepEqual(P.referenciasComValidacaoDocente(cruzDivergente), []);
  // Registrar/revogar altera o hash de contexto (invalida snapshot aprovado).
  const base = { ano: 6, bimestre: 1, objetivos: objs, mrdReferencias: refs };
  const sem = P.construirContextoHash(Object.assign({}, base, { validacoesDocentes: [] }));
  const com = P.construirContextoHash(Object.assign({}, base, { validacoesDocentes: [{ codigoObjetivo: 'OBJ-L', obra: 'Obra A', volume: 'Volume 2', secao: 'Frações', validadoPor: 'Prof. Teste', justificativa: 'Ok.' }] }));
  assert.notEqual(sem, com);
});
