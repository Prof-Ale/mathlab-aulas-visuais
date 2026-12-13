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
