'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const MRD=require('../js/mrd.js');
const sample=()=>({
 schema:'mathlab.biblioteca-export/1',
 geradoEm:'2026-12-12',
 versaoCatalogo:'2026-12-12',
 aviso:'Somente metadados autorizados.',
 obras:[{
  id:'MRD-MAT-2025-0005',
  referencia:'Autor. Título. Editora, 2025.',
  titulo:'Matemática em contextos',
  subtitulo:null,editora:'Editora',anoPublicacao:2025,anoEscolar:'1ª série EM',
  etapa:'Ensino Médio',tipoMaterial:'livro_didatico_estudante',colecao:'Coleção',nivelAnalise:'mapeado',
  secoes:[{titulo:'Medidas e notação científica',paginaInicio:8,paginaFim:23,habilidadesBncc:['EM13MAT103'],bimestre:1,eixo:null,topicos:['Grandezas'],grupo:null,anoEscolar:null}],
  limites:[]
 }]
});

test('aceita exportação MRD 1 e seleciona obra e seção por metadados',()=>{
 const data=sample();const r=MRD.validateExport(data);
 assert.equal(r.ok,true,r.error);
 const selected=MRD.findReference(data,'MRD-MAT-2025-0005','Medidas e notação científica');
 assert.equal(selected.obra.titulo,'Matemática em contextos');
 assert.deepEqual(selected.sec.habilidadesBncc,['EM13MAT103']);
});

test('rejeita identificadores e caminhos internos do Drive',()=>{
 for(const mutate of [
  d=>{d.obras[0].driveId='1Yz7KmKVxfbsbnyRQhUPqjvwIYaVJgIkD';},
  d=>{d.obras[0].localizacaoDrive='MathLab/Privado/obra.pdf';},
  d=>{d.aviso='ID Drive 1Yz7KmKVxfbsbnyRQhUPqjvwIYaVJgIkD';},
  d=>{d.obras[0].referencia='1Yz7KmKVxfbsbnyRQhUPqjvwIYaVJgIkD';},
  d=>{d.obras[0].referencia='https://drive.google.com/file/d/abc';}
 ]){const d=sample();mutate(d);assert.equal(MRD.validateExport(d).ok,false);}
});

test('rejeita campos extras, texto integral e estruturas de seção inválidas',()=>{
 const cases=[
  d=>{d.obras[0].observacoes='interno';},
  d=>{d.obras[0].textoIntegral='conteúdo protegido';},
  d=>{d.obras[0].secoes[0].pdfBase64='AAAA';},
  d=>{d.obras[0].secoes[0].habilidadesBncc=[{codigo:'EF06MA01'}];},
  d=>{d.obras[0].secoes[0].paginaInicio='8';}
 ];
 for(const mutate of cases){const d=sample();mutate(d);assert.equal(MRD.validateExport(d).ok,false);}
});

test('rejeita schema incompatível e arquivo sem obras',()=>{
 assert.equal(MRD.validateExport({schema:'mathlab.biblioteca-export/2',obras:[]}).ok,false);
 assert.equal(MRD.validateExport({schema:'mathlab.biblioteca-export/1',obras:{}}).ok,false);
});

test('correção 2027-01-01: aceita export atual com gate local, disciplina, bimestres e Português dormente separado',async ()=>{
 const d=sample();
 d.gate={estado:'nao_executado_homologacao_local',modo:'exportacao_local_homologacao',autorizadoPor:'Alessandro',justificativa:'Homologação local Fiscal e UX1 na nave-mãe; gdrive.exe ausente neste laptop',aviso:'Gate do Drive NÃO executado nesta exportação local de homologação.'};
 d.obras[0].disciplina='MAT';
 d.obras[0].bimestres=[2];
 d.obras[0].secoes[0].componente='MAT';
 d.obras[0].componentesDormentes={POR:{disciplina:'POR',estado:'dormente',secoes:[{titulo:'Aula 1 — Leitura fictícia',paginaInicio:10,paginaFim:12,habilidadesBncc:[],bimestre:2,eixo:null,topicos:[],grupo:null,anoEscolar:null,componente:'POR'}]}};
 const r=MRD.validateExport(d);
 assert.equal(r.ok,true,r.error);
 assert.match(r.gateWarning,/gate do Drive não foi executado/i);
 const svc=MRD.createMrdService({storage:createMemStorage(false),disableIndexedDb:true});
 const imp=await svc.importExport(d);
 assert.equal(imp.ok,true,imp.error);
 assert.match(imp.warning,/não é aprovação do gate/i);
 const st=svc.getStatus();
 assert.equal(st.worksCount,1);
 assert.equal(st.sectionsCount,1,'Português dormente não vira seção ativa');
 assert.equal(st.dormantSectionsCount,1);
 assert.equal(st.gate.estado,'nao_executado_homologacao_local');
 assert.match(svc.getUiState().message,/gate do Drive não foi executado/i);
 assert.equal(svc.listWorks({busca:'Leitura fictícia'}).length,0,'dormente fora da busca ativa');
});

test('correção 2027-01-01: campos novos continuam fechados por tipo, valor e limite',()=>{
 const base=()=>{const d=sample();d.gate={estado:'nao_executado_homologacao_local',modo:'exportacao_local_homologacao',autorizadoPor:'Alessandro',justificativa:'Homologação local Fiscal e UX1',aviso:'Gate não executado.'};d.obras[0].disciplina='MAT';d.obras[0].bimestres=[2];d.obras[0].secoes[0].componente='MAT';d.obras[0].componentesDormentes={POR:{disciplina:'POR',estado:'dormente',secoes:[{titulo:'Aula fictícia',habilidadesBncc:[],topicos:[],componente:'POR'}]}};return d;};
 for(const mutate of [
  d=>{d.campoLivre={};},
  d=>{d.gate.caminhoInterno='segredo';},
  d=>{d.gate.estado='aprovado';},
  d=>{d.gate.justificativa='curta';},
  d=>{d.obras[0].disciplina='XXX';},
  d=>{d.obras[0].bimestres=[2,2];},
  d=>{d.obras[0].bimestres=[5];},
  d=>{d.obras[0].secoes[0].componente='XXX';},
  d=>{d.obras[0].componentesDormentes.POR.nota='interna';},
  d=>{d.obras[0].componentesDormentes.POR.estado='ativo';},
  d=>{d.obras[0].componentesDormentes.POR.secoes[0].componente='MAT';},
  d=>{d.obras[0].componentesDormentes.POR.secoes[0].textoIntegral='protegido';}
 ]){const d=base();mutate(d);assert.equal(MRD.validateExport(d).ok,false);}
});

test('regressão 2027-01-01 23:52: nivelAnalise numérico e editora/ano ausentes são aceitos e normalizados',()=>{
 const d=sample();
 d.obras[0].titulo='A Conquista da Matemática — 7º ano';
 d.obras[0].nivelAnalise=2; // forma real dos mapas de 2018 na MRD
 const r=MRD.validateExport(d);
 assert.equal(r.ok,true,r.error);
 assert.equal(r.data.obras[0].nivelAnalise,'nivel_2_estrutural');
 assert.equal(d.obras[0].nivelAnalise,2,'original não é mutado');
 const seduc=sample();
 seduc.obras[0].editora=null;seduc.obras[0].anoPublicacao=null;seduc.obras[0].referencia=null;
 assert.equal(MRD.validateExport(seduc).ok,true,'ausente declarado é não declarado, não inválido');
});

test('regressão 2027-01-01 23:52: erro nomeia obra e campo, sem caminho nem ID interno',()=>{
 for(const [mutate,campo] of [
  [d=>{d.obras[0].editora={nome:'Editora'};},/campo editora/],
  [d=>{d.obras[0].anoPublicacao='2025';},/campo anoPublicacao/],
  [d=>{d.obras[0].nivelAnalise=9;},/campo nivelAnalise/],
  [d=>{d.obras[0].textoIntegral='protegido';},/campo textoIntegral/]
 ]){
  const d=sample();mutate(d);
  const r=MRD.validateExport(d);
  assert.equal(r.ok,false);
  assert.match(r.error,/Matemática em contextos/);
  assert.match(r.error,campo);
  assert.doesNotMatch(r.error,/MRD-MAT|C:\\|\/home\//);
 }
});

test('regressão 2027-01-01 23:52: forma real 35 obras, 752 ativas, 324 dormentes, SEDUC 7º volume 2',async ()=>{
 const secoes=(n,comp)=>Array.from({length:n},(_,i)=>({titulo:`Aula ${i+1} — Tema fictício ${i+1}`,paginaInicio:10+i,paginaFim:11+i,habilidadesBncc:[],bimestre:null,eixo:null,topicos:[],grupo:null,anoEscolar:null,componente:comp}));
 const obra=(id,titulo,ativas,dormentes,extra={})=>Object.assign({
  id,referencia:null,titulo,subtitulo:null,editora:null,anoPublicacao:null,
  anoEscolar:null,etapa:null,tipoMaterial:'livro_didatico_estudante',colecao:null,
  disciplina:'MAT',bimestres:null,nivelAnalise:'nivel_2_estrutural',
  secoes:secoes(ativas,'MAT'),
  componentesDormentes:dormentes?{POR:{disciplina:'POR',estado:'dormente',secoes:secoes(dormentes,'POR')}}:{},
  limites:[]
 },extra);
 const obras=[];
 // 8 SEDUC novos sem editora/ano formal: 7º ano e 1ª série, volumes 1 a 4.
 const mat7=[35,36,31,31],por7=[29,29,25,25],mat1=[29,29,25,25],por1=[29,29,25,25];
 for(let v=1;v<=4;v++){
  obras.push(obra(`MRD-MAT-2027-000${v}`,`Língua Portuguesa — Matemática: 7º ano — Volume ${v}`,mat7[v-1],por7[v-1],
   {subtitulo:`Livro do Estudante — ${v}º Bimestre`,anoEscolar:'7º ano',colecao:'Currículo em Ação',bimestres:[v]}));
  obras.push(obra(`MRD-MAT-2027-000${v+4}`,`Língua Portuguesa — Matemática: 1ª série — Volume ${v}`,mat1[v-1],por1[v-1],
   {subtitulo:`Livro do Estudante — ${v}º Bimestre`,anoEscolar:'1ª série',colecao:'Currículo em Ação',bimestres:[v]}));
 }
 // 4 do 6º ano já catalogados, ganhando Português dormente na mescla.
 const por6=[29,29,25,25];
 for(let v=1;v<=4;v++) obras.push(obra(`MRD-MAT-2026-000${v}`,`Língua Portuguesa — Matemática: 6º ano — Volume ${v}`,0,por6[v-1],
  {subtitulo:`Livro do Estudante — ${v}º Bimestre`,anoEscolar:'6º ano',colecao:'Currículo em Ação',bimestres:[v]}));
 // Restante do acervo: 23 obras somando as 511 seções ativas anteriores,
 // incluindo a forma real nivelAnalise numérico das obras de 2018.
 let restantes=511;
 for(let i=0;i<23;i++){
  const n=i===22?restantes:22;restantes-=n;
  obras.push(obra(`MRD-MAT-2018-00${String(i+1).padStart(2,'0')}`,`Obra fictícia do acervo ${i+1}`,n,0,
   i<4?{nivelAnalise:2,editora:'Editora FTD',anoPublicacao:2018}:{}));
 }
 const d={schema:'mathlab.biblioteca-export/1',geradoEm:'2027-01-01',versaoCatalogo:'2027-01-01',
  aviso:'Somente metadados autorizados.',
  gate:{estado:'nao_executado_homologacao_local',modo:'exportacao_local_homologacao',autorizadoPor:'Alessandro',justificativa:'Homologação local Fiscal e UX1 na nave-mãe',aviso:'Gate do Drive NÃO executado.'},
  obras};
 const r=MRD.validateExport(d);
 assert.equal(r.ok,true,r.error);
 const svc=MRD.createMrdService({storage:createMemStorage(false),disableIndexedDb:true});
 const imp=await svc.importExport(d);
 assert.equal(imp.ok,true,imp.error);
 const st=svc.getStatus();
 assert.equal(st.worksCount,35);
 assert.equal(st.sectionsCount,752);
 assert.equal(st.dormantSectionsCount,324);
 const seduc72=obras.find(o=>/7º ano — Volume 2/.test(o.titulo));
 const cls=MRD.classificarVolumeObra(seduc72,{});
 assert.equal(cls.volumeNumero,2);
 assert.equal(cls.estado,'declarado_metadados');
});

function createMemStorage(failWrite){
 const map=new Map();
 return {
  getItem(k){return map.has(k)?map.get(k):null;},
  setItem(k,v){if(failWrite)throw new Error('QuotaExceededError');map.set(k,String(v));},
  removeItem(k){map.delete(k);}
 };
}

test('serviço global MRD: importa, calcula hash, verifica integridade, seleciona e limpa sem mutar original',async ()=>{
 const storage=createMemStorage(false);
 const svc=MRD.createMrdService({storage,disableIndexedDb:true});
 assert.equal(svc.getStatus().disponivel,false);
 assert.deepEqual(svc.listWorks(),[]);

 const exp=sample();
 const res=await svc.importExport(exp);
 assert.equal(res.ok,true);
 assert.equal(res.status.disponivel,true);
 assert.equal(res.status.worksCount,1);
 assert.equal(res.status.sectionsCount,1);
 assert.match(res.status.hash,/^sha256-/);

 const integ=await svc.verifyIntegrity();
 assert.equal(integ.ok,true);

 const sel1=await svc.selectReference('MRD-MAT-2025-0005','Medidas e notação científica');
 assert.equal(sel1.ok,true);
 assert.equal(sel1.persisted,true);
 const refs=svc.getSelectedReferences();
 assert.equal(refs.length,1);
 assert.equal(refs[0].sectionTitle,'Medidas e notação científica');
 assert.deepEqual(refs[0].declaredSkills,['EM13MAT103']);

 // Recria serviço lendo do mesmo armazenamento persistente
 const svc2=MRD.createMrdService({storage,disableIndexedDb:true});
 await svc2.hydrate();
 assert.equal(svc2.getStatus().disponivel,true);
 assert.equal(svc2.getStatus().hash,res.status.hash);
 assert.equal(svc2.getSelections().length,1);

 await svc2.removeSelection('MRD-MAT-2025-0005','Medidas e notação científica');
 assert.equal(svc2.getSelections().length,0);

 await svc2.clearLibrary();
 assert.equal(svc2.getStatus().disponivel,false);
 assert.equal(svc2.getCatalog(),null);
});

test('serviço global MRD: falha de persistência não grava estado parcial e preserva estado anterior',async ()=>{
 const svcFail=MRD.createMrdService({storage:createMemStorage(true),disableIndexedDb:true});
 const r=await svcFail.importExport(sample());
 assert.equal(r.ok,false);
 assert.equal(svcFail.getStatus().disponivel,false);
});

test('detectarVolumes6Ano identifica volumes presentes, registra ausentes e marca ordem como inferida',()=>{
 const sint=[
  {id:'MRD-MAT-2099-0001',titulo:'Livro Sintético 6º ano Volume 1',anoEscolar:'6º ano',secoes:[{titulo:'Sistema de numeração decimal',paginaInicio:1,paginaFim:10,habilidadesBncc:['EF06MA01']}],limites:[]},
  {id:'MRD-MAT-2099-0002',titulo:'Livro Sintético 6º ano Volume 2',anoEscolar:'6º ano',secoes:[{titulo:'O conceito de fração',paginaInicio:11,paginaFim:20,habilidadesBncc:['EF06MA07']}],limites:[]}
 ];
 const det=MRD.detectarVolumes6Ano(sint);
 assert.equal(det.totalObras6Ano,2);
 assert.equal(det.encontrados.length,2);
 assert.equal(det.ausentes.length,2);
 assert.equal(det.completo,false);
 assert.equal(det.encontrados[0].ordemInferida,true);
 assert.equal(det.encontrados[0].requerConfirmacaoProfessor,true);
});

test('Correção 1: detecção e filtro de volumes usam classificação unificada e distinguem estados', async () => {
 const storage = createMemStorage(false);
 const svc = MRD.createMrdService({ storage, disableIndexedDb: true });
 const exp = {
  schema: 'mathlab.biblioteca-export/1',
  geradoEm: '2026-12-14',
  versaoCatalogo: '2026-12-14-vol',
  aviso: 'Sintético',
  obras: [
   { id: 'W-SEC-4', titulo: 'Matemática 6º ano', anoEscolar: '6º ano', secoes: [{ titulo: 'Figuras geométricas espaciais', paginaInicio: 2, paginaFim: 8 }], limites: [] },
   { id: 'W-CONFL', titulo: 'Matemática 6º ano Volume 1', anoEscolar: '6º ano', secoes: [{ titulo: 'Figuras geométricas espaciais', paginaInicio: 10, paginaFim: 20 }], limites: [] },
   { id: 'W-COL-3', titulo: 'Matemática 6º ano', colecao: 'Coleção Didática Volume 3', anoEscolar: '6º ano', secoes: [{ titulo: 'Números decimais e porcentagem', paginaInicio: 30, paginaFim: 40 }], limites: [] },
   { id: 'W-SEM-EVID', titulo: 'Caderno de Apoio 6º ano', anoEscolar: '6º ano', secoes: [{ titulo: 'Revisão geral', paginaInicio: 1, paginaFim: 5 }], limites: [] },
   { id: 'W-AUSENTE', titulo: 'Guia 6º ano', anoEscolar: '6º ano', secoes: [], limites: [] }
  ]
 };
 await svc.importExport(exp);
 const det = MRD.detectarVolumes6Ano(exp.obras);
 assert.ok(det.encontrados.some((e) => e.volume === 4 && e.obras.some((o) => o.id === 'W-SEC-4')));
 const filt4 = svc.listWorks({ volume: 'Volume 4' });
 assert.ok(filt4.some((o) => o.id === 'W-SEC-4' && o._volumeClassificacao.estado === 'inferido_conteudo'));
 assert.ok(filt4.some((o) => o.id === 'W-CONFL' && o._volumeClassificacao.conflitoMetadados === true));

 const filt3 = svc.listWorks({ volume: 'Volume 3' });
 assert.ok(filt3.some((o) => o.id === 'W-COL-3' && o._volumeClassificacao.estado === 'declarado_metadados'));

 const all = svc.listWorks();
 assert.equal(all.find((o) => o.id === 'W-SEM-EVID')._volumeClassificacao.estado, 'sem_evidencia_suficiente');
 assert.equal(all.find((o) => o.id === 'W-AUSENTE')._volumeClassificacao.estado, 'ausente');

 const conf = await svc.confirmarVolumeObra('W-SEC-4', 'Volume 4');
 assert.equal(conf.ok, true);
 assert.equal(conf.persisted, true);
 assert.equal(conf.classificacao.estado, 'confirmado_professor');
});

test('Correção 3: IndexedDB armazena catálogo completo e localStorage recebe apenas metadados mínimos', async () => {
 const storage = createMemStorage(false);
 let idbStore = null;
 const mockIdb = {
  async get() { return idbStore ? JSON.parse(JSON.stringify(idbStore)) : null; },
  async set(v) { idbStore = JSON.parse(JSON.stringify(v)); return true; },
  async clear() { idbStore = null; return true; }
 };
 const svc = MRD.createMrdService({ storage, indexedDbBackend: mockIdb });
 const exp = sample();
 const res = await svc.importExport(exp);
 assert.equal(res.ok, true);
 assert.equal(res.status.storageMode, 'indexeddb');
 assert.ok(idbStore && Array.isArray(idbStore.catalog.obras));
 const lsRaw = JSON.parse(storage.getItem(MRD.STORAGE_KEY));
 assert.equal(lsRaw.cacheSchema, MRD.CACHE_META_SCHEMA);
 assert.equal(lsRaw.catalog, undefined);

 // Falha de IndexedDB bloqueia sucesso falso da importação
 const failingIdb = {
  async get() { return null; },
  async set() { throw new Error('QuotaExceededError'); },
  async clear() { return true; }
 };
 const svcFailIdb = MRD.createMrdService({ storage: createMemStorage(false), indexedDbBackend: failingIdb });
 const failRes = await svcFailIdb.importExport(exp);
 assert.equal(failRes.ok, false);
 assert.match(failRes.error, /IndexedDB/);
 assert.ok(svcFailIdb.getStatus().persistenceError);

 // Precedência: cache com referência mais nova não sobrescreve catálogo íntegro do IndexedDB
 storage.setItem(MRD.STORAGE_KEY, JSON.stringify({ cacheSchema: MRD.CACHE_META_SCHEMA, recordVersion: 3, hash: 'sha256-' + '0'.repeat(64), importedAt: '2027-01-01T00:00:00.000Z' }));
 const svcHyd = MRD.createMrdService({ storage, indexedDbBackend: mockIdb });
 const stHyd = await svcHyd.hydrate();
 assert.equal(stHyd.disponivel, true);
 assert.equal(stHyd.hash, res.status.hash);

 // Limpeza integral
 await svcHyd.clearLibrary();
 assert.equal(idbStore, null);
 assert.equal(storage.getItem(MRD.STORAGE_KEY), null);
});

test('Achado D: falha de gravação na seleção ou confirmação de volume faz rollback e não declara persistência', async () => {
 let idbStore = null;
 let failSet = false;
 const mockIdb = {
  async get() { return idbStore ? JSON.parse(JSON.stringify(idbStore)) : null; },
  async set(v) { if (failSet) throw new Error('TransactionInactiveError'); idbStore = JSON.parse(JSON.stringify(v)); return true; },
  async clear() { idbStore = null; return true; }
 };
 const svc = MRD.createMrdService({ storage: createMemStorage(false), indexedDbBackend: mockIdb });
 const imp = await svc.importExport(sample());
 assert.equal(imp.ok, true);

 failSet = true;
 const rSel = await svc.selectReference('MRD-MAT-2025-0005', 'Medidas e notação científica');
 assert.equal(rSel.ok, false);
 assert.equal(rSel.persisted, false);
 assert.equal(svc.getSelections().length, 0);
 assert.ok(svc.getStatus().persistenceError);

 const rConf = await svc.confirmarVolumeObra('MRD-MAT-2025-0005', 'Volume 1');
 assert.equal(rConf.ok, false);
 assert.equal(rConf.persisted, false);
 assert.deepEqual(svc.getVolumeConfirmations(), {});

 failSet = false;
 const rOk = await svc.selectReference('MRD-MAT-2025-0005', 'Medidas e notação científica');
 assert.equal(rOk.ok, true);
 assert.equal(rOk.persisted, true);
 assert.equal(svc.getSelections().length, 1);
 assert.equal(svc.getStatus().persistenceError, null);
});

test('Correção 4 e 11: hash canônico diferencia SHA-256 vs FNV e fronteira rejeita caminhos internos e PDFs', async () => {
 const storage = createMemStorage(false);
 const svc = MRD.createMrdService({ storage, disableIndexedDb: true });
 const d1 = sample();
 const d2 = { obras: d1.obras, aviso: d1.aviso, versaoCatalogo: d1.versaoCatalogo, geradoEm: d1.geradoEm, schema: d1.schema };
 assert.equal(await MRD.computeExportHash(d1), await MRD.computeExportHash(d2));

 const fb = await MRD.computeExportHashDetailed(d1, { forceFallback: true });
 assert.match(fb.value, /^fnv-/);
 assert.equal(fb.isCryptographic, false);
 assert.match(fb.algorithm, /FNV-1a-64/);

 const impFb = await svc.importExport(d1, { forceFallback: true });
 assert.equal(impFb.ok, true);
 assert.equal(impFb.status.isCryptographicHash, false);
 const div = await svc.verifyIntegrity({ forceFallback: false });
 assert.equal(div.ok, false);
 assert.match(div.error, /Algoritmo/);

 for (const bad of [
  d => { d.obras[0].referencia = 'C:\\Privado\\livro.pdf'; },
  d => { d.obras[0].referencia = '/Users/prof/privado.pdf'; },
  d => { d.obras[0].referencia = 'http://127.0.0.1:8080/interno'; },
  d => { d.obras[0].secoes[0].titulo = 'data:application/pdf;base64,AAAA'; }
 ]) {
  const copy = sample();
  bad(copy);
  assert.equal(MRD.validateExport(copy).ok, false);
 }
});


test('P1.2: seleção distingue material estruturado do ano, multiano e apoio complementar', async () => {
 const svc = MRD.createMrdService({ storage: createMemStorage(false), disableIndexedDb: true });
 const exp = {
  schema: 'mathlab.biblioteca-export/1', geradoEm: '2026-12-14', versaoCatalogo: 'p1.2', aviso: 'Sintético',
  obras: [
   { id: 'W-6', titulo: 'Livro Matemática 6º ano', anoEscolar: '6º ano', etapa: 'Ensino Fundamental', tipoMaterial: 'livro_didatico_estudante', secoes: [{ titulo: 'Frações', anoEscolar: '6º ano' }], limites: [] },
   { id: 'W-MULTI', titulo: 'Coleção Matemática 6º ao 9º ano', anoEscolar: '6º ao 9º ano', etapa: 'Ensino Fundamental', tipoMaterial: 'livro_didatico_estudante', secoes: [{ titulo: 'Números racionais', anoEscolar: '6º ano' }, { titulo: 'Equações', anoEscolar: '7º ano' }], limites: [] },
   { id: 'W-RES', titulo: 'Caderno de Resolução 6º ano', anoEscolar: '6º ano', tipoMaterial: 'caderno_resolucao', secoes: [{ titulo: 'Respostas comentadas', anoEscolar: '6º ano' }], limites: [] },
   { id: 'W-SEM', titulo: 'Caderno de apoio 6º ano', anoEscolar: '6º ano', tipoMaterial: 'apoio', secoes: [], limites: [] }
  ]
 };
 assert.equal((await svc.importExport(exp)).ok, true);
 const principal = svc.listWorks({ anoEscolar: '6º ano', perfil: 'cruzamento' });
 assert.deepEqual(principal.map(x => x.id), ['W-6']);
 const apoio = svc.listWorks({ anoEscolar: '6º ano', perfil: 'apoio' });
 assert.ok(apoio.some(x => x.id === 'W-MULTI' && x._elegibilidadeCruzamento.categoria === 'estruturado_multiano'));
 assert.ok(apoio.some(x => x.id === 'W-RES' && x._elegibilidadeCruzamento.categoria === 'apoio_complementar'));
 assert.ok(apoio.some(x => x.id === 'W-SEM' && x._elegibilidadeCruzamento.categoria === 'apoio_sem_secoes'));
 assert.ok(svc.listWorks({ anoEscolar: '6º ano' }).some(x => x.id === 'W-MULTI'));
});

test('P2 Codex: detecta anos distintos nas seções como multiano e impede vazamento no cruzamento', async () => {
  const svc = MRD.createMrdService({ storage: createMemStorage(false), disableIndexedDb: true });
  const exp = {
    schema: 'mathlab.biblioteca-export/1', geradoEm: '2026-12-15', versaoCatalogo: 'p2-elegibilidade', aviso: 'Sintético',
    obras: [
      { id: 'W-6-PURO', titulo: 'Matemática 6o ano', anoEscolar: '6o ano', tipoMaterial: 'livro_didatico_estudante', secoes: [{ titulo: 'Frações', anoEscolar: '6º ano' }, { titulo: 'Decimais', anoEscolar: '6° ano' }], limites: [] },
      { id: 'W-6-7', titulo: 'Matemática 6º ano com extensão', anoEscolar: '6º ano', tipoMaterial: 'livro_didatico_estudante', secoes: [{ titulo: 'Frações', anoEscolar: '6º ano' }, { titulo: 'Números inteiros', anoEscolar: '7º ano' }], limites: [] },
      { id: 'W-6-7-8', titulo: 'Matemática 6º ano ciclo', anoEscolar: '6º ano', tipoMaterial: 'livro_didatico_estudante', secoes: [{ titulo: 'Frações', anoEscolar: '6o ano' }, { titulo: 'Equações', anoEscolar: '7o ano' }, { titulo: 'Polinômios', anoEscolar: '8o ano' }], limites: [] },
      { id: 'W-6A9', titulo: 'Coleção 6º ao 9º ano', anoEscolar: '6º ao 9º ano', tipoMaterial: 'livro_didatico_estudante', secoes: [{ titulo: 'Naturais', anoEscolar: '6º ano' }], limites: [] },
      { id: 'W-CONTRADIT', titulo: 'Obra contraditória 6º ano', anoEscolar: '6º ano', tipoMaterial: 'livro_didatico_estudante', secoes: [{ titulo: 'Equações 7º', anoEscolar: '7º ano' }], limites: [] },
      { id: 'W-INCOMP', titulo: 'Obra sem ano', tipoMaterial: 'livro_didatico_estudante', secoes: [{ titulo: 'Tópico sem ano' }], limites: [] }
    ]
  };
  assert.equal((await svc.importExport(exp)).ok, true);

  const cruz = svc.listWorks({ anoEscolar: '6º ano', perfil: 'cruzamento' });
  assert.deepEqual(cruz.map((x) => x.id), ['W-6-PURO']);
  assert.equal(cruz[0]._elegibilidadeCruzamento.categoria, 'estruturado_ano_especifico');
  assert.equal(cruz[0]._elegibilidadeCruzamento.elegivelAutomaticamente, true);

  assert.deepEqual(svc.listWorks({ anoEscolar: '6o ano', perfil: 'cruzamento' }).map((x) => x.id), ['W-6-PURO']);

  const apoio6 = svc.listWorks({ anoEscolar: '6º ano', perfil: 'apoio' });
  const porId = new Map(apoio6.map((x) => [x.id, x._elegibilidadeCruzamento]));
  assert.equal(porId.get('W-6-7').categoria, 'estruturado_multiano');
  assert.equal(porId.get('W-6-7').requerRevisaoDocente, true);
  assert.equal(porId.get('W-6-7-8').categoria, 'estruturado_multiano');
  assert.equal(porId.get('W-6A9').categoria, 'estruturado_multiano');
  assert.equal(porId.get('W-CONTRADIT').categoria, 'revisao_manual');
  assert.equal(porId.get('W-CONTRADIT').elegivelAutomaticamente, false);

  const todas = svc.listWorks({});
  const incomp = todas.find((x) => x.id === 'W-INCOMP');
  assert.equal(incomp._elegibilidadeCruzamento.categoria, 'revisao_manual');
  assert.equal(incomp._elegibilidadeCruzamento.elegivelAutomaticamente, false);
});

test('P2 Codex: normaliza 10/11/12 com 1a/2a/3a serie EM e expande intervalos intermediarios', async () => {
  const svc = MRD.createMrdService({ storage: createMemStorage(false), disableIndexedDb: true });
  const exp = {
    schema: 'mathlab.biblioteca-export/1', geradoEm: '2026-12-15', versaoCatalogo: 'p2-em', aviso: 'Sintético',
    obras: [
      { id: 'EM-1', titulo: 'Matemática 1ª série EM', anoEscolar: '1ª série EM', tipoMaterial: 'livro_didatico_estudante', secoes: [{ titulo: 'Funções', anoEscolar: '1ª série do Ensino Médio' }], limites: [] },
      { id: 'EM-2', titulo: 'Matemática 2ª série EM', anoEscolar: '2a serie EM', tipoMaterial: 'livro_didatico_estudante', secoes: [{ titulo: 'Trigonometria', anoEscolar: '2° ano EM' }], limites: [] },
      { id: 'EM-3', titulo: 'Matemática 3ª série EM', anoEscolar: '3ª série EM', tipoMaterial: 'livro_didatico_estudante', secoes: [{ titulo: 'Geometria Analítica', anoEscolar: '3ª série EM' }], limites: [] },
      { id: 'EM-1A3', titulo: 'Coleção Ensino Médio', anoEscolar: '1ª a 3ª série EM', tipoMaterial: 'livro_didatico_estudante', secoes: [{ titulo: 'Revisão Geral', anoEscolar: '1ª a 3ª série EM' }], limites: [] },
      { id: 'EM-APOIO', titulo: 'Caderno de Resolução 1ª série EM', anoEscolar: '1ª série EM', tipoMaterial: 'caderno_resolucao', secoes: [{ titulo: 'Respostas', anoEscolar: '1ª série EM' }], limites: [] },
      { id: 'EM-SEMSEC', titulo: 'Documento Curricular 1ª série EM', anoEscolar: '1ª série EM', tipoMaterial: 'apoio', secoes: [], limites: [] },
      { id: 'EF-6A9', titulo: 'Coleção 6º ao 9º ano', anoEscolar: '6º ao 9º ano', tipoMaterial: 'livro_didatico_estudante', secoes: [{ titulo: 'Equações', anoEscolar: '7º ano' }], limites: [] }
    ]
  };
  assert.equal((await svc.importExport(exp)).ok, true);

  // Equivalencia 10 <-> 1a serie EM, 11 <-> 2a serie EM, 12 <-> 3a serie EM
  assert.deepEqual(svc.listWorks({ anoEscolar: '10', perfil: 'cruzamento' }).map((x) => x.id), ['EM-1']);
  assert.deepEqual(svc.listWorks({ anoEscolar: '1ª série EM', perfil: 'cruzamento' }).map((x) => x.id), ['EM-1']);
  assert.deepEqual(svc.listWorks({ anoEscolar: '11', perfil: 'cruzamento' }).map((x) => x.id), ['EM-2']);
  assert.deepEqual(svc.listWorks({ anoEscolar: '2ª série EM', perfil: 'cruzamento' }).map((x) => x.id), ['EM-2']);
  assert.deepEqual(svc.listWorks({ anoEscolar: '12', perfil: 'cruzamento' }).map((x) => x.id), ['EM-3']);
  assert.deepEqual(svc.listWorks({ anoEscolar: '3ª série EM', perfil: 'cruzamento' }).map((x) => x.id), ['EM-3']);

  // Materiais de apoio e multiano do EM nao entram automaticamente no cruzamento, mas seguem disponiveis em apoio
  const apoio10 = svc.listWorks({ anoEscolar: '10', perfil: 'apoio' }).map((x) => x.id);
  assert.ok(apoio10.includes('EM-1A3'));
  assert.ok(apoio10.includes('EM-APOIO'));
  assert.ok(apoio10.includes('EM-SEMSEC'));
  assert.ok(!apoio10.includes('EM-1'));

  // Intervalos intermediarios no EM (11 / 2a serie EM em 1a a 3a serie EM) e no EF (7o ano em 6o ao 9o ano)
  assert.deepEqual(svc.listWorks({ anoEscolar: '11', perfil: 'apoio' }).map((x) => x.id), ['EM-1A3']);
  assert.deepEqual(svc.listWorks({ anoEscolar: '7º ano', perfil: 'apoio' }).map((x) => x.id), ['EF-6A9']);
  assert.deepEqual(svc.listWorks({ anoEscolar: '7º ano', perfil: 'cruzamento' }).map((x) => x.id), []);
});


test('P2 Codex: usa a etapa para diferenciar 1º ano do EF e 1º ano do EM', async () => {
  const svc = MRD.createMrdService({ storage: createMemStorage(false), disableIndexedDb: true });
  const exp = {
    schema: 'mathlab.biblioteca-export/1', geradoEm: '2026-12-15', versaoCatalogo: 'p2-etapa-em', aviso: 'Sintético',
    obras: [
      {
        id: 'EM-ANO-CONTEXTUAL', titulo: 'Matemática 1º ano', anoEscolar: '1º ano', etapa: 'Ensino Médio',
        tipoMaterial: 'livro_didatico_estudante',
        secoes: [
          { titulo: 'Funções', anoEscolar: '1º ano' },
          { titulo: 'Modelagem matemática', anoEscolar: null }
        ],
        limites: []
      },
      {
        id: 'EF-ANO-CONTEXTUAL', titulo: 'Matemática 1º ano', anoEscolar: '1º ano', etapa: 'Ensino Fundamental',
        tipoMaterial: 'livro_didatico_estudante',
        secoes: [{ titulo: 'Números e operações', anoEscolar: '1º ano' }],
        limites: []
      }
    ]
  };
  assert.equal((await svc.importExport(exp)).ok, true);

  const ensinoMedio = svc.listWorks({ anoEscolar: '10', perfil: 'cruzamento' });
  assert.deepEqual(ensinoMedio.map((x) => x.id), ['EM-ANO-CONTEXTUAL']);
  assert.deepEqual(ensinoMedio[0]._elegibilidadeCruzamento.anosDetectados, ['10']);

  const ensinoMedioPorExtenso = svc.listWorks({ anoEscolar: '1ª série EM', perfil: 'cruzamento' });
  assert.deepEqual(ensinoMedioPorExtenso.map((x) => x.id), ['EM-ANO-CONTEXTUAL']);

  const fundamental = svc.listWorks({ anoEscolar: '1º ano', perfil: 'cruzamento' });
  assert.deepEqual(fundamental.map((x) => x.id), ['EF-ANO-CONTEXTUAL']);
  assert.deepEqual(fundamental[0]._elegibilidadeCruzamento.anosDetectados, ['1']);
});
