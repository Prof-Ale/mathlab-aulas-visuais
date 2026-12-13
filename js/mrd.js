/* Validador de fronteira para a exportação privada da Biblioteca MRD.
   Aceita somente mathlab.biblioteca-export/1 e campos de metadados permitidos. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.MathLabMRD=factory();
})(typeof self!=='undefined'?self:this,function(){
  'use strict';
  const SCHEMA='mathlab.biblioteca-export/1';
  const TOP=new Set(['schema','geradoEm','versaoCatalogo','aviso','obras']);
  const WORK=new Set(['id','referencia','titulo','subtitulo','editora','anoPublicacao','anoEscolar','etapa','tipoMaterial','colecao','nivelAnalise','secoes','limites']);
  const SECTION=new Set(['titulo','paginaInicio','paginaFim','habilidadesBncc','bimestre','eixo','topicos','grupo','anoEscolar']);
  const FORBIDDEN=/^(driveId|drive_id|localizacaoDrive|localizacao_drive|observacoes|caminhoDrive|caminho_drive|pdf|pdfBase64|textoIntegral|conteudoIntegral)$/i;
  const fail=error=>({ok:false,error});
  function validateExport(data){
    if(!data||typeof data!=='object'||Array.isArray(data)||data.schema!==SCHEMA||!Array.isArray(data.obras))return fail('Arquivo incompatível. Esperado mathlab.biblioteca-export/1 com a lista obras.');
    if(Object.keys(data).some(k=>!TOP.has(k)))return fail('O arquivo contém campos não autorizados no nível principal.');
    const serialized=JSON.stringify(data);
    if(/drive\.google\.com|ID Drive\s+[A-Za-z0-9_-]{20,}|(^|[^A-Za-z0-9_-])[A-Za-z0-9_-]{28,}($|[^A-Za-z0-9_-])/i.test(serialized))return fail('O arquivo contém identificador ou endereço interno do Google Drive.');
    if(/drive\.google\.com|ID Drive\s+[A-Za-z0-9_-]{20,}/i.test(serialized))return fail('O arquivo contém identificador ou endereço interno do Google Drive.');
    for(const obra of data.obras){
      if(!obra||typeof obra!=='object'||Array.isArray(obra)||Object.keys(obra).some(k=>!WORK.has(k)||FORBIDDEN.test(k)))return fail('Uma obra contém campos não autorizados ou dados internos.');
      if(typeof obra.id!=='string'||typeof obra.titulo!=='string'||!Array.isArray(obra.secoes)||!Array.isArray(obra.limites))return fail('Uma obra não atende à estrutura mínima do export.');
      if(obra.limites.some(x=>typeof x!=='string'))return fail('Os limites de uma obra devem ser textos curtos.');
      for(const sec of obra.secoes){
        if(!sec||typeof sec!=='object'||Array.isArray(sec)||Object.keys(sec).some(k=>!SECTION.has(k)||FORBIDDEN.test(k)))return fail('Uma seção contém campos não autorizados.');
        if(typeof sec.titulo!=='string'||(sec.habilidadesBncc!=null&&(!Array.isArray(sec.habilidadesBncc)||sec.habilidadesBncc.some(x=>typeof x!=='string'))))return fail('Uma seção possui título ou habilidades em formato inválido.');
        if(sec.topicos!=null&&(!Array.isArray(sec.topicos)||sec.topicos.some(x=>typeof x!=='string')))return fail('Os tópicos de uma seção devem ser textos.');
        if(sec.paginaInicio!=null&&!Number.isFinite(sec.paginaInicio))return fail('Página inicial inválida.');
        if(sec.paginaFim!=null&&!Number.isFinite(sec.paginaFim))return fail('Página final inválida.');
      }
    }
    return {ok:true,data};
  }
  function findReference(data,workId,sectionTitle){
    const check=validateExport(data);if(!check.ok)return null;
    const obra=data.obras.find(x=>x.id===workId);if(!obra)return null;
    const sec=sectionTitle?obra.secoes.find(x=>x.titulo===sectionTitle):null;
    return {obra,sec:sec||null};
  }
  return Object.freeze({SCHEMA,validateExport,findReference});
});
