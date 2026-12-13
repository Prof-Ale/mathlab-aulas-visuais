/* Adaptador de importação do MathLab Motion Lab 0.1.0.
   Preserva o projeto de origem integralmente em meta.motionLabProject.
   Não renderiza animações: converte cenas em blocos didáticos e mantém os dados temporais. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'));
  else root.MathLabMotion = factory(root.MathLabCore);
})(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';
  const CONTRACT_VERSION = '0.1.0';
  const SCHEMA = 'mathlab.material/2';

  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;
  const validTime = (v) => typeof v === 'number' && Number.isFinite(v);

  function validateProject(p) {
    const errors = [];
    const add = (path, message) => errors.push(path + ': ' + message);
    if (!isObject(p)) return { valid: false, errors: ['$: deve ser um objeto.'] };
    if (p.contractVersion !== CONTRACT_VERSION) add('$.contractVersion', 'versão incompatível; esperado 0.1.0.');
    if (!nonEmpty(p.projectId) || !/^[a-z0-9][a-z0-9._-]*$/.test(p.projectId)) add('$.projectId', 'identificador inválido.');
    const m = p.metadata;
    if (!isObject(m)) add('$.metadata', 'deve ser um objeto.');
    else {
      ['title', 'author', 'description'].forEach(k => { if (!nonEmpty(m[k])) add('$.metadata.' + k, 'deve ser texto não vazio.'); });
      if (m.language !== 'pt-BR') add('$.metadata.language', 'deve ser pt-BR.');
      if (typeof m.projectVersion !== 'string' || !/^\d+\.\d+\.\d+$/.test(m.projectVersion)) add('$.metadata.projectVersion', 'versão inválida.');
    }
    const l = p.learning;
    if (!isObject(l)) add('$.learning', 'deve ser um objeto.');
    else {
      ['stage', 'audience', 'objective'].forEach(k => { if (!nonEmpty(l[k])) add('$.learning.' + k, 'deve ser texto não vazio.'); });
      if (!Array.isArray(l.priorKnowledge) || l.priorKnowledge.some(x => !nonEmpty(x))) add('$.learning.priorKnowledge', 'deve ser lista de textos.');
    }
    const c = p.content;
    if (!isObject(c)) add('$.content', 'deve ser um objeto.');
    else {
      if (!nonEmpty(c.domain)) add('$.content.domain', 'deve ser texto não vazio.');
      if (!Array.isArray(c.concepts) || !c.concepts.length || c.concepts.some(x => !nonEmpty(x))) add('$.content.concepts', 'deve conter ao menos um conceito textual.');
      ['definitions', 'formulas', 'sources'].forEach(k => { if (c[k] !== undefined && !Array.isArray(c[k])) add('$.content.' + k, 'deve ser uma lista.'); });
    }
    const f = p.film;
    if (!isObject(f)) add('$.film', 'deve ser um objeto.');
    else {
      ['width', 'height'].forEach(k => { if (!Number.isInteger(f[k]) || f[k] <= 0) add('$.film.' + k, 'deve ser inteiro positivo.'); });
      if (!validTime(f.fps) || f.fps <= 0 || f.fps > 120) add('$.film.fps', 'deve estar entre 0 e 120.');
      if (!validTime(f.duration) || f.duration <= 0) add('$.film.duration', 'deve ser positiva.');
    }
    if (!Array.isArray(p.scenes) || !p.scenes.length) add('$.scenes', 'deve conter ao menos uma cena.');
    else {
      const ids = new Set();
      p.scenes.forEach((s, i) => {
        const path = '$.scenes[' + i + ']';
        if (!isObject(s)) { add(path, 'deve ser um objeto.'); return; }
        if (!nonEmpty(s.id)) add(path + '.id', 'deve ser texto não vazio.');
        else if (ids.has(s.id)) add(path + '.id', 'identificador duplicado.');
        else ids.add(s.id);
        if (!validTime(s.start) || s.start < 0) add(path + '.start', 'deve ser tempo não negativo.');
        if (!validTime(s.end) || !validTime(s.start) || s.end <= s.start) add(path + '.end', 'deve ser maior que start.');
        if (isObject(f) && validTime(f.duration) && validTime(s.end) && s.end > f.duration) add(path + '.end', 'ultrapassa a duração do filme.');
        if (!nonEmpty(s.pedagogicalPurpose)) add(path + '.pedagogicalPurpose', 'deve ser texto não vazio.');
        if (!Array.isArray(s.content) || s.content.some(x => !nonEmpty(x))) add(path + '.content', 'deve ser lista de textos.');
        if (!isObject(s.visual) || !nonEmpty(s.visual.description)) add(path + '.visual.description', 'deve ser texto não vazio.');
        if (!nonEmpty(s.textEquivalent)) add(path + '.textEquivalent', 'equivalente textual obrigatório.');
        if (s.data !== undefined && !isObject(s.data)) add(path + '.data', 'deve ser objeto.');
      });
    }
    if (!Array.isArray(p.assets)) add('$.assets', 'deve ser uma lista.');
    else p.assets.forEach((a, i) => {
      if (!isObject(a)) { add('$.assets[' + i + ']', 'deve ser objeto.'); return; }
      ['id', 'license', 'description'].forEach(k => { if (!nonEmpty(a[k])) add('$.assets[' + i + '].' + k, 'deve ser texto não vazio.'); });
      if (!['image', 'audio', 'video', 'font', 'data', 'other'].includes(a.kind)) add('$.assets[' + i + '].kind', 'tipo inválido.');
      if (!nonEmpty(a.uri)) add('$.assets[' + i + '].uri', 'URI obrigatória.');
    });
    const a = p.accessibility;
    if (!isObject(a)) add('$.accessibility', 'deve ser um objeto.');
    else ['essentialInformationHasTextEquivalent', 'colorNotSoleCarrier', 'audioNotRequired'].forEach(k => { if (a[k] !== true) add('$.accessibility.' + k, 'deve ser true.'); });
    const v = p.validation;
    if (!isObject(v)) add('$.validation', 'deve ser um objeto.');
    else {
      if (!['draft', 'validating', 'approved', 'rejected', 'needs-review'].includes(v.status)) add('$.validation.status', 'estado inválido.');
      if (!Array.isArray(v.checks)) add('$.validation.checks', 'deve ser uma lista.');
      if (!Array.isArray(v.limitations) || v.limitations.some(x => !nonEmpty(x))) add('$.validation.limitations', 'deve ser lista de textos.');
      if (v.status === 'approved' && Array.isArray(v.checks) && v.checks.some(x => x.status === 'failed' || x.status === 'not-run')) add('$.validation.status', 'projeto aprovado contém verificações pendentes ou reprovadas.');
    }
    return { valid: errors.length === 0, errors };
  }

  function slugId(s, fallback) {
    const x = String(s || fallback).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 40);
    return /^[A-Za-z]/.test(x) ? x : 'scene_' + x;
  }

  function toMaterial(project) {
    const check = validateProject(project);
    if (!check.valid) return { ok: false, errors: check.errors, error: check.errors.join('\n') };
    const scenes = project.scenes.slice().sort((a, b) => a.start - b.start || a.end - b.end);
    const blocks = scenes.map((s, i) => {
      const content = [
        '**Finalidade pedagógica:** ' + s.pedagogicalPurpose,
        '',
        '**Intervalo:** ' + s.start + ' s a ' + s.end + ' s.',
        '',
        '**Conteúdo da cena:**',
        ...s.content.map(x => '- ' + x),
        '',
        '**Descrição visual:** ' + s.visual.description,
        s.visual.motion ? '**Movimento:** ' + s.visual.motion : '',
        Array.isArray(s.visual.emphasis) && s.visual.emphasis.length ? '**Ênfases:** ' + s.visual.emphasis.join(', ') : '',
        '',
        '**Equivalente textual:** ' + s.textEquivalent
      ].filter(Boolean).join('\n');
      return { id: slugId(s.id, 'scene' + (i + 1)), type: 'visual', title: 'Cena ' + (i + 1) + ': ' + s.id, content };
    });
    const formulas = project.content.formulas || [];
    if (formulas.length) blocks.push({
      id: 'motion_formulas', type: 'conceito', title: 'Expressões e fórmulas do projeto',
      content: formulas.map(x => '**' + x.expression + '**\n\n' + x.meaning).join('\n\n')
    });
    const defs = project.content.definitions || [];
    if (defs.length) blocks.push({
      id: 'motion_definitions', type: 'nota', title: 'Definições do projeto',
      content: defs.map(x => '**' + x.term + '**: ' + x.meaning).join('\n\n')
    });
    blocks.push({
      id: 'motion_accessibility', type: 'acessibilidade', title: 'Acessibilidade e equivalentes textuais',
      content: (project.accessibility.notes || []).join('\n') || 'O projeto declara equivalentes textuais para as informações essenciais, não depende exclusivamente de cor e não exige áudio.'
    });
    const material = C.normalize({
      schema: SCHEMA, contractVersion: '2.1',
      title: project.metadata.title,
      author: project.metadata.author,
      discipline: project.content.domain,
      level: project.learning.stage,
      topic: project.metadata.title,
      duration: project.film.duration + ' segundos de animação',
      epistemicType: project.content.domain === 'Matemática' ? 'formal' : undefined,
      objectives: [project.learning.objective],
      prerequisites: project.learning.priorKnowledge,
      limitations: [
        'Importado do MathLab Motion Lab ' + CONTRACT_VERSION + '. O projeto original foi preservado em meta.motionLabProject.',
        'A importação organiza cenas como blocos didáticos. Ela não executa nem renderiza a animação no MathLab Aulas Visuais.',
        ...(project.validation.limitations || [])
      ],
      blocks,
      references: (project.content.sources || []).map(s => ({ title: s.title, url: s.uri, accessLevel: 'nao-verificado', verified: false })),
      meta: {
        generatedBy: 'manual',
        sourceSystem: 'MathLab Motion Lab',
        motionLab: { contractVersion: CONTRACT_VERSION, projectId: project.projectId, film: C.clone(project.film), validationStatus: project.validation.status, renderStatus: 'not-rendered' },
        motionLabProject: C.clone(project)
      }
    });
    return {
      ok: true,
      material,
      warnings: [
        'Projeto Motion Lab passou pelas verificações estruturais básicas do adaptador de importação.',
        'As cenas foram convertidas em blocos visuais e os dados originais permanecem em meta.motionLabProject.',
        'A animação não foi renderizada. O MathLab Aulas Visuais ainda não executa diretamente cenas Motion Lab.'
      ],
      stats: { scenes: scenes.length, assets: project.assets.length, duration: project.film.duration }
    };
  }

  return { CONTRACT_VERSION, validateProject, toMaterial };
});
