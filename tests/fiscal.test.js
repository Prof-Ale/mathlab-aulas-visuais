'use strict';
// Testes da Fase I1 do Fiscal embarcado: trava de hash da cópia
// vendorizada, golden set fictício, painel somente leitura e recusa
// quando a cópia diverge ou o retrato reprova.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const Fiscal = require('../js/fiscal.js');
const Painel = require('../js/fiscal-painel.js');

// Trava de hash: o hash da fonte canônica mora aqui e no painel. Editar
// js/fiscal.js à mão, ou atualizar a cópia sem atualizar esta trava,
// reprova o teste em vez de embarcar duas verdades.
const HASH_FONTE_ESPERADO = '6e1917b79e43d47b75095c12186b8305b4694de329bb8c13d4d2de240d4601e2';

test('trava de hash: cópia vendorizada confere com a fonte canônica', () => {
  assert.equal(Fiscal.FISCAL_SOURCE_HASH, HASH_FONTE_ESPERADO);
  assert.equal(Painel.HASH_ESPERADO, HASH_FONTE_ESPERADO);
  const codigo = fs.readFileSync(path.join(__dirname, '..', 'js', 'fiscal.js'), 'utf8');
  assert.ok(codigo.includes(HASH_FONTE_ESPERADO), 'hash gravado na cópia');
});

test('sha256 puro do navegador confere com o do Node', () => {
  for (const texto of ['', 'Fiscal', 'ação çãõ 123', 'x'.repeat(500)]) {
    assert.equal(
      Fiscal.sha256Hex(texto),
      crypto.createHash('sha256').update(texto).digest('hex')
    );
  }
});

test('golden set fictício: grader acerta todos os vereditos', () => {
  const caminho = path.join(__dirname, 'fixtures', 'fiscal-golden-set.json');
  const golden = JSON.parse(fs.readFileSync(caminho, 'utf8'));
  const resultados = Fiscal.gradeGoldenSet(golden);
  assert.equal(resultados.length, 12);
  for (const r of resultados) assert.ok(r.ok, r.id + ': ' + r.failures.join('; '));
});

test('painel recusa recomendar se a cópia divergir do hash', () => {
  const divergente = { ...Fiscal, FISCAL_SOURCE_HASH: '0'.repeat(64) };
  const r = Painel.revisar({}, { fiscal: divergente });
  assert.equal(r.ok, false);
  assert.equal(r.recusado, true);
  assert.equal(r.fichas.length, 0);
  assert.match(Painel.html(r), /Sem recomendação/);
});

test('painel somente leitura: html sem botão e sem escrita', () => {
  const r = {
    ok: true, recusado: false, motivos: [], divergencias: [],
    proposta: [{
      objetivo: 'OBJ-1', descricao: 'Objetivo fictício', faltaValidar: 'Falta sua validação.',
      fichas: [{
        tarefa: 't1', objetivo: 'OBJ-1', obra: 'Obra <b>X</b>', secao: 'Seção',
        referencia: 'Obra <b>X</b> / Seção', doLivroSeduc: false,
        classificacao: 'inconclusiva', buscaOutrosVolumes: 'mantida',
        evidenciasCitadas: ['código BNCC declarado pela editora'], ressalvas: ['Declaração não é validação.'],
        trajetoria: ['triagem', 'parada_homologacao'],
        grader: { veredito: 'aprovado', nota: 100, falhas: [] },
        aguardandoHomologacao: true
      }]
    }]
  };
  const h = Painel.html(r);
  assert.ok(!/<button/i.test(h), 'nenhum botão novo de escrita');
  assert.ok(!/<b>X<\/b>/.test(h), 'título escapado, sem injeção');
  assert.match(h, /aguardando sua homologação/);
});

test('fiação I1: index e manifest carregam o Fiscal depois do planejamento e antes do app', () => {
  const raiz = path.join(__dirname, '..');
  const index = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
  const manifest = JSON.parse(fs.readFileSync(path.join(raiz, 'manifest.json'), 'utf8'));
  const ordem = ['js/planejamento.js', 'js/fiscal.js', 'js/fiscal-painel.js', 'js/app.js'];
  const posIndex = ordem.map((s) => index.indexOf('<script src="' + s + '"></script>'));
  assert.ok(posIndex.every((p) => p >= 0), 'scripts do Fiscal no index.html');
  assert.deepEqual([...posIndex].sort((a, b) => a - b), posIndex, 'ordem no index.html');
  const posManifest = ordem.map((s) => manifest.modulos.indexOf(s));
  assert.ok(posManifest.every((p) => p >= 0), 'módulos do Fiscal no manifest.json');
  assert.deepEqual([...posManifest].sort((a, b) => a - b), posManifest, 'ordem no manifest.json');
});

test('fiação I1: vBimestre chama o painel somente leitura, sem gravar decisão', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(app.includes('window.MathLabFiscalPainel.revisar(x)'), 'painel recebe o contexto de bimContexto');
  assert.ok(app.includes('window.MathLabFiscalPainel.html('), 'painel entra no html da tela');
  const painel = fs.readFileSync(path.join(__dirname, '..', 'js', 'fiscal-painel.js'), 'utf8');
  assert.ok(!/<button/.test(painel), 'painel sem botão');
  assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(/.test(painel), 'painel sem escrita nem rede');
});

// Correção da homologação real de 2026-12-30.
const MRD = require('../js/mrd.js');
const Planejamento = require('../js/planejamento.js');

function catalogoFicticio() {
  return {
    schema: 'mathlab.biblioteca-export/1', geradoEm: '2026-12-30',
    versaoCatalogo: 'ficticio', aviso: 'Somente metadados fictícios.',
    obras: [
      {
        id: 'MRD-MAT-2018-0002', titulo: 'A Conquista da Matemática — 7º ano',
        editora: 'Editora FTD', anoEscolar: '7º ano', tipoMaterial: 'manual_do_professor',
        secoes: [
          { titulo: 'Números inteiros', paginaInicio: 10, paginaFim: 30, habilidadesBncc: ['EF07MA03'] },
          { titulo: 'O conjunto dos números racionais', paginaInicio: 80, paginaFim: 120, habilidadesBncc: ['EF07MA08', 'EF07MA10', 'EF07MA12'] }
        ],
        limites: []
      },
      {
        id: 'SEDUC-7-V2', titulo: 'Livro do Estudante — Matemática 7º ano Volume 2',
        editora: 'Secretaria da Educação do Estado de São Paulo', anoEscolar: '7º ano',
        tipoMaterial: 'livro_didatico_estudante',
        secoes: [
          { titulo: 'Frações e números racionais', paginaInicio: 5, paginaFim: 40, habilidadesBncc: ['EF07MA08', 'EF07MA12'] }
        ],
        limites: []
      }
    ]
  };
}
function memoria() {
  const map = new Map();
  return { getItem: (k) => map.get(k) || null, setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) };
}
async function servicoFicticio() {
  const svc = MRD.createMrdService({ storage: memoria(), disableIndexedDb: true });
  const r = await svc.importExport(catalogoFicticio());
  assert.equal(r.ok, true, r.error);
  return svc;
}

test('correção: declarar Obra anual sem volume persiste e a referência carrega a declaração', async () => {
  const svc = await servicoFicticio();
  const conf = await svc.confirmarVolumeObra('MRD-MAT-2018-0002', 'Obra anual sem volume');
  assert.equal(conf.ok, true, conf.error);
  assert.equal(conf.classificacao.volume, 'Obra anual (sem volume)');
  assert.equal(conf.classificacao.confirmadoProfessor, true);
  const refs = svc.getWorkReferences('MRD-MAT-2018-0002');
  assert.equal(refs.length, 2);
  assert.ok(refs.every((r) => r.volume === 'Obra anual (sem volume)'));
});

test('correção: livro da SEDUC do ano e do volume do bimestre é achado no acervo importado', async () => {
  const svc = await servicoFicticio();
  const achado = svc.buscarLivroSeduc(7, 2);
  assert.equal(achado.status, 'encontrado');
  assert.equal(achado.candidatos[0].workId, 'SEDUC-7-V2');
  assert.equal(achado.referencias.length, 1);
  assert.equal(achado.referencias[0].bimestreDeclarado, 2);
  assert.equal(achado.referencias[0].bimestreOrigem, 'volume_declarado');
  assert.equal(svc.buscarLivroSeduc(7, 3).status, 'nao_encontrado');
  assert.equal(svc.buscarLivroSeduc(8, 2).status, 'nao_encontrado');
});

test('correção: dois livros SEDUC candidatos viram ambiguidade declarada, sem escolha silenciosa', async () => {
  const svc = MRD.createMrdService({ storage: memoria(), disableIndexedDb: true });
  const cat = catalogoFicticio();
  cat.obras.push({ ...cat.obras[1], id: 'SEDUC-7-V2-B', titulo: 'Livro do Estudante — Matemática 7º ano Volume 2 (outra edição)' });
  await svc.importExport(cat);
  const achado = svc.buscarLivroSeduc(7, 2);
  assert.equal(achado.status, 'ambiguo');
  assert.equal(achado.candidatos.length, 2);
  assert.equal(achado.referencias.length, 0);
});

function contextoProposta() {
  const objetivos = [
    { id: 'OBJ-016', bnccCodigos: ['EF07MA08'], descricao: 'Frações como parte-todo, quociente, razão e operador.' },
    { id: 'OBJ-017', bnccCodigos: ['EF07MA10'], descricao: 'Comparar e ordenar números racionais.' },
    { id: 'OBJ-018', bnccCodigos: ['EF07MA12'], descricao: 'Quatro operações com frações.' },
    { id: 'OBJ-019', bnccCodigos: ['EF07MA12'], descricao: 'Quatro operações com racionais.' }
  ];
  const refObra = {
    workId: 'MRD-MAT-2018-0002', title: 'A Conquista da Matemática — 7º ano',
    sectionTitle: 'O conjunto dos números racionais', volume: 'Obra anual (sem volume)',
    declaredSkills: ['EF07MA08', 'EF07MA10', 'EF07MA12'], bimestreDeclarado: null, bimestreOrigem: null
  };
  const refSeduc = {
    workId: 'SEDUC-7-V2', title: 'Livro do Estudante — Matemática 7º ano Volume 2',
    sectionTitle: 'Frações e números racionais', volume: 'Volume 2',
    declaredSkills: ['EF07MA08', 'EF07MA12'], bimestreDeclarado: 2, bimestreOrigem: 'volume_declarado'
  };
  const referencias = [refObra, refSeduc];
  return {
    objetivos,
    mrdReferencias: [{ ...refObra, sectionTitle: null }],
    fiscalReferencias: referencias,
    cruzamentoFiscal: Planejamento.cruzarObjetivosComMrd(objetivos, referencias, { ano: 7, bimestre: 2, validacoesDocentes: [] }),
    cruzamentoMrd: { porObjetivo: [] },
    contextoAtual: { ano: 7, bimestre: 2, validacoesDocentes: [] },
    fiscalSeduc: { status: 'encontrado', candidatos: [{ workId: 'SEDUC-7-V2', title: refSeduc.title, volume: 'Volume 2' }] }
  };
}

test('correção: Fiscal monta a proposta do bimestre na ordem do guia, obra mais SEDUC', () => {
  const r = Painel.revisar(contextoProposta());
  assert.equal(r.ok, true, (r.motivos || []).join('; '));
  assert.deepEqual(r.proposta.map((p) => p.objetivo), ['OBJ-016', 'OBJ-017', 'OBJ-018', 'OBJ-019']);
  const h = Painel.html(r);
  assert.match(h, /Proposta do bimestre/);
  assert.match(h, /O conjunto dos números racionais/);
  assert.match(h, /Livro da SEDUC/);
  assert.match(h, /inconclusiva/);
  assert.match(h, /Falta sua validação/);
  assert.ok(!/tarefa montável|retrato:/.test(h));
  assert.ok(!/<button/i.test(h));
});

test('correção: cartão do Fiscal sempre visível, sem referência diz o próximo clique', () => {
  const r = Painel.revisar({
    objetivos: [{ id: 'OBJ-016', bnccCodigos: ['EF07MA08'], descricao: 'Frações.' }],
    mrdReferencias: [], fiscalReferencias: [],
    contextoAtual: { ano: 7, bimestre: 2, validacoesDocentes: [] },
    fiscalSeduc: { status: 'nao_encontrado', candidatos: [] }
  });
  const h = Painel.html(r);
  assert.match(h, /Fiscal de Homologação/);
  assert.match(h, /Gerenciar biblioteca/);
  assert.match(h, /Selecionar obra/);
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(!app.includes('x.objetivos.length && x.mrdReferencias.length && window.MathLabFiscalPainel'),
    'painel não some mais sem referência');
  assert.ok(app.includes('Obra anual sem volume'), 'declaração na tela da biblioteca');
});

test('correção: declaração de obra anual sobrevive a fechar e reabrir', async () => {
  const storage = memoria();
  const svc = MRD.createMrdService({ storage, disableIndexedDb: true });
  await svc.importExport(catalogoFicticio());
  await svc.confirmarVolumeObra('MRD-MAT-2018-0002', 'Obra anual sem volume');
  const svc2 = MRD.createMrdService({ storage, disableIndexedDb: true });
  await svc2.hydrate();
  assert.equal(svc2.getVolumeConfirmations()['MRD-MAT-2018-0002'], 'Obra anual sem volume');
  assert.ok(svc2.getWorkReferences('MRD-MAT-2018-0002')
    .every((r) => r.volume === 'Obra anual (sem volume)'));
});

// Correção da homologação real de 2027-01-01: lista gigantesca e busca SEDUC.
test('correção 2027-01-01: SEDUC achado com editora SEDUC-SP, ano no título e bimestre no subtítulo', async () => {
  const svc = MRD.createMrdService({ storage: memoria(), disableIndexedDb: true });
  const cat = catalogoFicticio();
  cat.obras[1] = {
    id: 'SEDUC-7-B2', titulo: 'Matemática — 7º ano', subtitulo: 'Livro do Estudante — 2º Bimestre',
    editora: 'SEDUC-SP', anoEscolar: null, tipoMaterial: 'livro_didatico_estudante',
    secoes: [{ titulo: 'Frações e números racionais', paginaInicio: 5, paginaFim: 40, habilidadesBncc: ['EF07MA08'] }],
    limites: []
  };
  const imp = await svc.importExport(cat);
  assert.equal(imp.ok, true, imp.error);
  const achado = svc.buscarLivroSeduc(7, 2);
  assert.equal(achado.status, 'encontrado', JSON.stringify(achado));
  assert.equal(achado.candidatos[0].workId, 'SEDUC-7-B2');
  assert.equal(achado.candidatos[0].volume, 'Volume 2');
  assert.match(achado.candidatos[0].procedencia, /Volume 2.*2º bimestre|2º bimestre.*Volume 2/);
  assert.equal(achado.referencias[0].volume, 'Volume 2');
  assert.equal(achado.referencias[0].bimestreDeclarado, 2);
  assert.equal(achado.referencias[0].bimestreOrigem, 'volume_declarado');
});

test('correção 2027-01-01: SEDUC Currículo em Ação do 8º ano volume 3 é achado pela regra volume igual ao bimestre', async () => {
  const svc = MRD.createMrdService({ storage: memoria(), disableIndexedDb: true });
  const cat = catalogoFicticio();
  cat.obras.push({
    id: 'SEDUC-8-V3', titulo: 'Currículo em Ação — Matemática 8º ano', subtitulo: 'Livro do Estudante — Volume 3',
    editora: 'Governo do Estado de São Paulo', anoEscolar: '8º ano', tipoMaterial: 'livro_didatico_estudante',
    secoes: [{ titulo: 'Porcentagem', paginaInicio: 5, paginaFim: 40, habilidadesBncc: ['EF08MA04'] }],
    limites: []
  });
  await svc.importExport(cat);
  const achado = svc.buscarLivroSeduc(8, 3);
  assert.equal(achado.status, 'encontrado', JSON.stringify(achado));
  assert.equal(achado.candidatos[0].workId, 'SEDUC-8-V3');
  assert.equal(svc.buscarLivroSeduc(8, 2).status, 'nao_encontrado');
});

test('correção 2027-01-01: SEDUC só inferido por conteúdo não entra em silêncio, pede confirmação', async () => {
  const svc = MRD.createMrdService({ storage: memoria(), disableIndexedDb: true });
  const cat = catalogoFicticio();
  cat.obras[1] = {
    id: 'SEDUC-7-INFERIDO', titulo: 'Matemática — 7º ano', subtitulo: 'Livro do Estudante',
    editora: 'Secretaria da Educação', anoEscolar: '7º ano', tipoMaterial: 'livro_didatico_estudante',
    secoes: [{ titulo: 'Conceito de fração e números fracionários', paginaInicio: 5, paginaFim: 40, habilidadesBncc: [] }],
    limites: []
  };
  await svc.importExport(cat);
  const achado = svc.buscarLivroSeduc(7, 2);
  assert.equal(achado.status, 'nao_confirmado', JSON.stringify(achado));
  assert.equal(achado.referencias.length, 0);
  assert.equal(achado.candidatos[0].workId, 'SEDUC-7-INFERIDO');
  const r = Painel.revisar({
    objetivos: [{ id: 'OBJ-016', bnccCodigos: ['EF07MA08'], descricao: 'Frações.' }],
    mrdReferencias: [], fiscalReferencias: [],
    contextoAtual: { ano: 7, bimestre: 2, validacoesDocentes: [] },
    fiscalSeduc: achado
  });
  assert.match(Painel.html(r), /Volume 2/);
  assert.match(Painel.html(r), /confirm/i);
});

test('correção 2027-01-01: proposta mostra no máximo 3 por objetivo e recolhe o resto sem perder dado', () => {
  const objetivos = [
    { id: 'OBJ-016', bnccCodigos: ['EF07MA08'], descricao: 'Representar frações associadas às ideias de partes de inteiros, resultado da divisão, razão e operador.' },
    { id: 'OBJ-018', bnccCodigos: ['EF07MA12'], descricao: 'Resolver problemas envolvendo as quatro operações fundamentais com frações.' }
  ];
  const mk = (secao, skills) => ({
    workId: 'MRD-MAT-2018-0002', title: 'A Conquista da Matemática — 7º ano',
    sectionTitle: secao, volume: 'Obra anual (sem volume)',
    declaredSkills: skills || [], bimestreDeclarado: null, bimestreOrigem: null
  });
  const referencias = [
    mk('A ideia de números inteiros'), mk('O conjunto dos números inteiros'),
    mk('Módulo de um número inteiro'), mk('Comparação de números inteiros'),
    mk('Adição de números inteiros'), mk('Subtração de números inteiros'),
    mk('Multiplicação de números inteiros'), mk('Divisão exata de números inteiros'),
    mk('Frações: partes de inteiros, divisão, razão e operador'),
    mk('Representar frações como resultado da divisão e razão')
  ];
  const ctx = {
    objetivos,
    mrdReferencias: [{ ...referencias[0], sectionTitle: null }],
    fiscalReferencias: referencias,
    cruzamentoFiscal: Planejamento.cruzarObjetivosComMrd(objetivos, referencias, { ano: 7, bimestre: 2, validacoesDocentes: [] }),
    cruzamentoMrd: { porObjetivo: [] },
    contextoAtual: { ano: 7, bimestre: 2, validacoesDocentes: [] },
    fiscalSeduc: { status: 'nao_encontrado', candidatos: [], referencias: [] }
  };
  const r = Painel.revisar(ctx);
  assert.equal(r.ok, true, (r.motivos || []).join('; '));
  const item = r.proposta.find((p) => p.objetivo === 'OBJ-016');
  assert.ok(item.fichas.length >= 8, 'fixture gera lista grande: ' + item.fichas.length);
  assert.ok(item.fichasVisiveis.length <= 3, 'visíveis no máximo 3');
  assert.equal(item.fichasVisiveis.length + item.fichasRecolhidas.length, item.fichas.length, 'nada some');
  assert.match(item.fichasVisiveis[0].secao, /Frações/, 'relação mais forte primeiro');
  assert.ok(item.fichas.every((f) => f.classificacao !== 'direta'), 'temática nunca vira direta');
  const h = Painel.html(r);
  assert.match(h, /<details/);
  assert.match(h, new RegExp('Mais ' + item.fichasRecolhidas.length + ' seções'));
  const avisos = h.split('Relação temática não vira direta').length - 1;
  assert.ok(avisos <= 2, 'aviso uma vez por objetivo, não por seção: ' + avisos);
  assert.ok(!/<button/i.test(h), 'sem botão de escrita');
  const semRef = r.proposta.find((p) => p.objetivo === 'OBJ-018');
  assert.match(semRef.faltaValidar, /Nenhuma seção|Falta/);
});
