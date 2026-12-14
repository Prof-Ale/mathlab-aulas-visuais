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

 const sel1=svc.selectReference('MRD-MAT-2025-0005','Medidas e notação científica');
 assert.equal(sel1.ok,true);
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

 svc2.removeSelection('MRD-MAT-2025-0005','Medidas e notação científica');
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
