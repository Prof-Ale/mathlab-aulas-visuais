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
    const obj = (v, path, required, allowed) => {
      if (!isObject(v)) { add(path, 'deve ser um objeto.'); return false; }
      for (const key of required) if (!Object.prototype.hasOwnProperty.call(v,key)) add(path+'.'+key,'campo obrigatório ausente.');
      for (const key of Object.keys(v)) if (!allowed.includes(key)) add(path+'.'+key,'propriedade não permitida pelo contrato 0.1.0.');
      return true;
    };
    const str = (v, path, min=1) => { if (typeof v !== 'string' || v.length < min) add(path,'deve ser texto com comprimento mínimo '+min+'.'); };
    const arr = (v, path, itemCheck) => {
      if (!Array.isArray(v)) { add(path,'deve ser uma lista.'); return false; }
      v.forEach((item,i)=>itemCheck(item,path+'['+i+']')); return true;
    };
    const validDate = (v) => {
      if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
      const [y,m,d]=v.split('-').map(Number), dt=new Date(Date.UTC(y,m-1,d));
      return dt.getUTCFullYear()===y && dt.getUTCMonth()===m-1 && dt.getUTCDate()===d;
    };
    const validDateTime = (v) => {
      if (typeof v !== 'string') return false;
      const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-]\d{2}:\d{2})$/.exec(v);
      if(!m)return false;
      const [y,mo,d,h,mi,s]=m.slice(1,7).map(Number);
      const dt=new Date(Date.UTC(y,mo-1,d));
      if(dt.getUTCFullYear()!==y||dt.getUTCMonth()!==mo-1||dt.getUTCDate()!==d||h>23||mi>59||s>59)return false;
      if(m[7]!=="Z"){const oh=Number(m[7].slice(1,3)),om=Number(m[7].slice(4,6));if(oh>23||om>59)return false;}
      return Number.isFinite(Date.parse(v));
    };
    const validUri = (v, absolute) => {
      if(typeof v!=="string"||/\s/.test(v)||/%(?![0-9A-Fa-f]{2})/.test(v))return false;
      try { if(absolute&&!/^[A-Za-z][A-Za-z0-9+.-]*:/.test(v))return false; new URL(v,absolute?undefined:'https://mathlab.invalid/base/'); return true; } catch(_){return false;}
    };
    const rootAllowed=['contractVersion','projectId','metadata','learning','content','film','scenes','assets','accessibility','validation'];
    if (!obj(p,'$',rootAllowed,rootAllowed)) return {valid:false,errors};
    if (p.contractVersion !== CONTRACT_VERSION) add('$.contractVersion','versão incompatível; esperado 0.1.0.');
    str(p.projectId,'$.projectId');
    if(typeof p.projectId==='string'&&!/^[a-z0-9][a-z0-9._-]*$/.test(p.projectId))add('$.projectId','identificador inválido.');

    const metadataAllowed=['title','language','author','projectVersion','description','createdAt'];
    if(obj(p.metadata,'$.metadata',['title','language','author','projectVersion','description'],metadataAllowed)){
      ['title','author','description'].forEach(k=>str(p.metadata[k],'$.metadata.'+k));
      if(p.metadata.language!=='pt-BR')add('$.metadata.language','deve ser pt-BR.');
      if(typeof p.metadata.projectVersion!=='string'||!/^[0-9]+\.[0-9]+\.[0-9]+$/.test(p.metadata.projectVersion))add('$.metadata.projectVersion','versão inválida.');
      if(p.metadata.createdAt!==undefined&&!validDateTime(p.metadata.createdAt))add('$.metadata.createdAt','formato date-time inválido.');
    }
    const learningAllowed=['stage','audience','objective','priorKnowledge'];
    if(obj(p.learning,'$.learning',learningAllowed,learningAllowed)){
      ['stage','audience','objective'].forEach(k=>str(p.learning[k],'$.learning.'+k));
      arr(p.learning.priorKnowledge,'$.learning.priorKnowledge',(x,path)=>str(x,path));
    }
    const contentAllowed=['domain','concepts','definitions','formulas','sources'];
    if(obj(p.content,'$.content',['domain','concepts','sources'],contentAllowed)){
      str(p.content.domain,'$.content.domain');
      arr(p.content.concepts,'$.content.concepts',(x,path)=>str(x,path));
      if(Array.isArray(p.content.concepts)&&p.content.concepts.length===0)add('$.content.concepts','deve conter ao menos um conceito.');
      if(p.content.definitions!==undefined)arr(p.content.definitions,'$.content.definitions',(x,path)=>{
        if(obj(x,path,['term','meaning'],['term','meaning'])){str(x.term,path+'.term');str(x.meaning,path+'.meaning');}
      });
      if(p.content.formulas!==undefined)arr(p.content.formulas,'$.content.formulas',(x,path)=>{
        if(obj(x,path,['expression','meaning'],['expression','meaning'])){str(x.expression,path+'.expression');str(x.meaning,path+'.meaning');}
      });
      arr(p.content.sources,'$.content.sources',(x,path)=>{
        if(obj(x,path,['title','uri'],['title','uri','accessedAt'])){
          str(x.title,path+'.title');
          if(!validUri(x.uri,true))add(path+'.uri','deve ser URI absoluta válida.');
          if(x.accessedAt!==undefined&&!validDate(x.accessedAt))add(path+'.accessedAt','formato date inválido.');
        }
      });
    }
    const filmAllowed=['width','height','fps','duration'];
    if(obj(p.film,'$.film',filmAllowed,filmAllowed)){
      if(!Number.isInteger(p.film.width)||p.film.width<1||p.film.width>7680)add('$.film.width','deve ser inteiro entre 1 e 7680.');
      if(!Number.isInteger(p.film.height)||p.film.height<1||p.film.height>4320)add('$.film.height','deve ser inteiro entre 1 e 4320.');
      if(!validTime(p.film.fps)||p.film.fps<=0||p.film.fps>120)add('$.film.fps','deve ser maior que zero e no máximo 120.');
      if(!validTime(p.film.duration)||p.film.duration<=0)add('$.film.duration','deve ser positiva.');
    }
    const sceneAllowed=['id','start','end','pedagogicalPurpose','content','visual','textEquivalent','data'];
    arr(p.scenes,'$.scenes',(s,path)=>{
      if(!obj(s,path,['id','start','end','pedagogicalPurpose','content','visual','textEquivalent'],sceneAllowed))return;
      str(s.id,path+'.id'); if(!validTime(s.start)||s.start<0)add(path+'.start','deve ser número maior ou igual a zero.');
      if(!validTime(s.end)||s.end<=0)add(path+'.end','deve ser número positivo.');
      if(validTime(s.start)&&validTime(s.end)&&s.end<=s.start)add(path+'.end','deve ser maior que start.');
      if(isObject(p.film)&&validTime(p.film.duration)&&validTime(s.end)&&s.end>p.film.duration)add(path+'.end','ultrapassa a duração do filme.');
      str(s.pedagogicalPurpose,path+'.pedagogicalPurpose');
      arr(s.content,path+'.content',(x,pth)=>str(x,pth));
      if(obj(s.visual,path+'.visual',['description'],['description','motion','emphasis'])){
        str(s.visual.description,path+'.visual.description');
        if(s.visual.motion!==undefined&&typeof s.visual.motion!=='string')add(path+'.visual.motion','deve ser texto.');
        if(s.visual.emphasis!==undefined)arr(s.visual.emphasis,path+'.visual.emphasis',(x,pth)=>str(x,pth));
      }
      if(typeof s.textEquivalent!=='string'||s.textEquivalent.length<1)add(path+'.textEquivalent','equivalente textual obrigatório.');
      if(s.data!==undefined&&!isObject(s.data))add(path+'.data','deve ser objeto.');
    });
    if(Array.isArray(p.scenes)){
      const ids=new Set();p.scenes.forEach((s,i)=>{if(isObject(s)&&typeof s.id==='string'){if(ids.has(s.id))add('$.scenes['+i+'].id','identificador duplicado.');ids.add(s.id);}});
    }
    const assetAllowed=['id','kind','uri','license','description','source'];
    arr(p.assets,'$.assets',(a,path)=>{
      if(obj(a,path,['id','kind','uri','license','description'],assetAllowed)){
        ['id','license','description'].forEach(k=>str(a[k],path+'.'+k));
        if(!['image','audio','video','font','data','other'].includes(a.kind))add(path+'.kind','tipo inválido.');
        if(!validUri(a.uri,false))add(path+'.uri','deve ser URI-reference válida.');
        if(a.source!==undefined&&typeof a.source!=='string')add(path+'.source','deve ser texto.');
      }
    });
    const accessAllowed=['essentialInformationHasTextEquivalent','colorNotSoleCarrier','audioNotRequired','keyboardReviewRequired','notes'];
    if(obj(p.accessibility,'$.accessibility',['essentialInformationHasTextEquivalent','colorNotSoleCarrier','audioNotRequired','keyboardReviewRequired'],accessAllowed)){
      ['essentialInformationHasTextEquivalent','colorNotSoleCarrier','audioNotRequired'].forEach(k=>{if(p.accessibility[k]!==true)add('$.accessibility.'+k,'deve ser true.');});
      if(typeof p.accessibility.keyboardReviewRequired!=='boolean')add('$.accessibility.keyboardReviewRequired','deve ser booleano.');
      if(p.accessibility.notes!==undefined)arr(p.accessibility.notes,'$.accessibility.notes',(x,path)=>str(x,path));
    }
    const validationAllowed=['status','checks','limitations','reviewedAt','reviewer'];
    if(obj(p.validation,'$.validation',['status','checks','limitations'],validationAllowed)){
      if(!['draft','validating','approved','rejected','needs-review'].includes(p.validation.status))add('$.validation.status','estado inválido.');
      arr(p.validation.checks,'$.validation.checks',(x,path)=>{
        if(obj(x,path,['name','status','evidence'],['name','status','evidence','tool'])){
          str(x.name,path+'.name');
          if(!['passed','failed','not-run','not-applicable'].includes(x.status))add(path+'.status','estado de verificação inválido.');
          if(typeof x.evidence!=='string')add(path+'.evidence','deve ser texto.');
          if(x.tool!==undefined&&typeof x.tool!=='string')add(path+'.tool','deve ser texto.');
        }
      });
      arr(p.validation.limitations,'$.validation.limitations',(x,path)=>str(x,path));
      if(p.validation.reviewedAt!==undefined&&!validDateTime(p.validation.reviewedAt))add('$.validation.reviewedAt','formato date-time inválido.');
      if(p.validation.reviewer!==undefined&&typeof p.validation.reviewer!=='string')add('$.validation.reviewer','deve ser texto.');
      if(p.validation.status==='approved'){
        if(!Array.isArray(p.validation.checks)||p.validation.checks.length===0)add('$.validation.checks','approved exige ao menos uma verificação registrada.');
        else p.validation.checks.forEach((x,i)=>{if(isObject(x)){if(!['passed','not-applicable'].includes(x.status))add('$.validation.checks['+i+'].status','approved exige passed ou not-applicable.');if(x.status==='passed'&&!nonEmpty(x.evidence))add('$.validation.checks['+i+'].evidence','verificação aprovada exige evidência.');}});
        if(!nonEmpty(p.validation.reviewer))add('$.validation.reviewer','approved exige responsável pela revisão.');
        if(!validDateTime(p.validation.reviewedAt))add('$.validation.reviewedAt','approved exige data de revisão válida.');
      }
    }
    return { valid: errors.length === 0, errors };
  }


  const svgEsc = (v) => String(v == null ? '' : v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
  const svgNum = (v, fallback=0) => Number.isFinite(v) ? v : fallback;
  const svgColor = (v, fallback='#1769aa') => typeof v==='string' && (/^#[0-9a-f]{3,8}$/i.test(v)||/^(black|white|red|blue|green|orange|purple|gray|grey)$/i.test(v)) ? v : fallback;

  function sceneToSvg(scene, film, projectTitle) {
    const w=svgNum(film.width,1920),h=svgNum(film.height,1080),data=isObject(scene.data)?scene.data:{};
    const bg=svgColor(data.background,'#fbfaf7');
    const parts=['<rect width="100%" height="100%" fill="'+bg+'"/>'];
    const title=String(data.title||projectTitle||scene.id||'Cena Motion Lab');
    if(data.graph&&data.graph.type==='quadratic'){
      const g=data.graph,a=svgNum(g.a,1),b=svgNum(g.b,0),cc=svgNum(g.c,0);
      const xMin=svgNum(g.xMin,-5),xMax=svgNum(g.xMax,5),yMin=svgNum(g.yMin,-5),yMax=svgNum(g.yMax,10);
      if(xMax>xMin&&yMax>yMin){
        /* Invariante Motion Lab: 7:3 entre px/unidade em x e em y
           (original x=280, y=120). A área do gráfico é letterboxada dentro
           da caixa disponível para preservar a razão sem mudar a matemática,
           os limites nem os tempos das cenas. */
        const pad={l:Math.round(w*.08),r:Math.round(w*.05),t:Math.round(h*.12),b:Math.round(h*.14)};
        const boxW=w-pad.l-pad.r,boxH=h-pad.t-pad.b;
        const unitY=Math.min(boxH/(yMax-yMin),boxW/((xMax-xMin)*7/3)),unitX=unitY*7/3;
        const plotW=unitX*(xMax-xMin),plotH=unitY*(yMax-yMin);
        const plot={l:pad.l+(boxW-plotW)/2,t:pad.t+(boxH-plotH)/2};
        plot.r=plot.l+plotW;plot.b=plot.t+plotH;
        const sx=x=>plot.l+(x-xMin)*unitX;
        const sy=y=>plot.b-(y-yMin)*unitY;
        for(let x=Math.ceil(xMin);x<=xMax;x++){parts.push('<line x1="'+sx(x)+'" y1="'+plot.t+'" x2="'+sx(x)+'" y2="'+plot.b+'" stroke="#e5e7eb" stroke-width="2"/>');}
        for(let y=Math.ceil(yMin);y<=yMax;y++){parts.push('<line x1="'+plot.l+'" y1="'+sy(y)+'" x2="'+plot.r+'" y2="'+sy(y)+'" stroke="#e5e7eb" stroke-width="2"/>');}
        if(yMin<=0&&yMax>=0)parts.push('<line x1="'+plot.l+'" y1="'+sy(0)+'" x2="'+plot.r+'" y2="'+sy(0)+'" stroke="#172b4d" stroke-width="4"/>');
        if(xMin<=0&&xMax>=0)parts.push('<line x1="'+sx(0)+'" y1="'+plot.t+'" x2="'+sx(0)+'" y2="'+plot.b+'" stroke="#172b4d" stroke-width="4"/>');
        let d='';for(let n=0;n<=180;n++){const x=xMin+(xMax-xMin)*n/180,y=a*x*x+b*x+cc;d+=(n?'L':'M')+sx(x).toFixed(2)+' '+sy(y).toFixed(2)+' ';}
        parts.push('<path d="'+d.trim()+'" fill="none" stroke="'+svgColor(g.color,'#1769aa')+'" stroke-width="9" stroke-linecap="round"/>');
        const delta=b*b-4*a*cc;
        if(a!==0&&delta>=0&&g.showRoots!==false){const r1=(-b-Math.sqrt(delta))/(2*a),r2=(-b+Math.sqrt(delta))/(2*a);[r1,r2].forEach((x,i)=>{const cx=sx(x),cy=sy(0);const marker=i===0?'<circle cx="'+cx+'" cy="'+cy+'" r="14" fill="#c44d36"/>':'<polygon points="'+cx+','+(cy-17)+' '+(cx+17)+','+cy+' '+cx+','+(cy+17)+' '+(cx-17)+','+cy+'" fill="#c44d36"/>';parts.push(marker+'<text x="'+(cx+18)+'" y="'+(cy-18)+'" font-size="30" fill="#172b4d">x'+(i+1)+'</text>');});}
        if(a!==0&&g.showVertex!==false){const vx=-b/(2*a),vy=a*vx*vx+b*vx+cc;parts.push('<circle cx="'+sx(vx)+'" cy="'+sy(vy)+'" r="17" fill="#d18a24"/><text x="'+(sx(vx)+20)+'" y="'+(sy(vy)-22)+'" font-size="30" fill="#172b4d">Vértice</text>');}if(a!==0&&g.showAxisOfSymmetry===true){const vx=-b/(2*a);parts.push('<line x1="'+sx(vx)+'" y1="'+plot.t+'" x2="'+sx(vx)+'" y2="'+plot.b+'" stroke="#d18a24" stroke-width="4" stroke-dasharray="16 12"/>');}
      }
    }
    if(Array.isArray(data.elements))data.elements.forEach(el=>{
      if(!isObject(el))return;const color=svgColor(el.color);
      if(el.type==='text')parts.push('<text x="'+svgNum(el.x,80)+'" y="'+svgNum(el.y,140)+'" font-size="'+svgNum(el.size,30)+'" font-weight="'+svgNum(el.weight,600)+'" text-anchor="'+(el.align==='center'?'middle':el.align==='right'?'end':'start')+'" fill="'+color+'">'+svgEsc(el.text||'')+'</text>');
      else if(el.type==='line')parts.push('<line x1="'+svgNum(el.x1)+'" y1="'+svgNum(el.y1)+'" x2="'+svgNum(el.x2)+'" y2="'+svgNum(el.y2)+'" stroke="'+color+'" stroke-width="'+svgNum(el.width,4)+'"'+(el.dash?' stroke-dasharray="12 10"':'')+'/>' );
      else if(el.type==='circle')parts.push('<circle cx="'+svgNum(el.x)+'" cy="'+svgNum(el.y)+'" r="'+Math.max(0,svgNum(el.radius,10))+'" fill="'+(el.fill===false?'none':svgColor(el.fill,color))+'" stroke="'+(el.stroke?svgColor(el.stroke,color):'none')+'" stroke-width="'+svgNum(el.strokeWidth,3)+'"/>');
      else if(el.type==='rect')parts.push('<rect x="'+svgNum(el.x)+'" y="'+svgNum(el.y)+'" width="'+Math.max(0,svgNum(el.width))+'" height="'+Math.max(0,svgNum(el.height))+'" fill="'+(el.fill?svgColor(el.fill,color):'none')+'" stroke="'+(el.stroke?svgColor(el.stroke,color):'none')+'" stroke-width="'+svgNum(el.strokeWidth,3)+'"/>');
      else if(el.type==='polyline'&&Array.isArray(el.points)){const pts=el.points.filter(p=>isObject(p)&&Number.isFinite(p.x)&&Number.isFinite(p.y)).map(p=>p.x+','+p.y).join(' ');if(pts)parts.push('<polyline points="'+pts+'" fill="none" stroke="'+color+'" stroke-width="'+svgNum(el.width,4)+'" stroke-linecap="round" stroke-linejoin="round"/>');}
      else if(el.type==='point')parts.push('<circle cx="'+svgNum(el.x)+'" cy="'+svgNum(el.y)+'" r="'+Math.max(0,svgNum(el.radius,9))+'" fill="'+color+'"/>');
    });
    if(data.graph||Array.isArray(data.elements))parts.push('<text x="120" y="88" font-size="48" font-weight="700" fill="#172b4d">'+svgEsc(title)+'</text>');
    if(!data.graph&&(!Array.isArray(data.elements)||data.elements.length===0)){
      parts.push('<text x="'+(w*.08)+'" y="'+(h*.42)+'" font-size="'+Math.round(h*.07)+'" font-weight="700" fill="#172b4d">'+svgEsc(title)+'</text>');
      const desc=String(scene.visual&&scene.visual.description||scene.textEquivalent||'');
      parts.push('<text x="'+(w*.08)+'" y="'+(h*.55)+'" font-size="'+Math.round(h*.035)+'" fill="#536273">'+svgEsc(desc.slice(0,220))+'</text>');
    }
    const desc=String(scene.textEquivalent||scene.visual&&scene.visual.description||'Cena didática Motion Lab');
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" role="img" aria-label="'+svgEsc(desc)+'"><title>'+svgEsc(title)+'</title><desc>'+svgEsc(desc)+'</desc>'+parts.join('')+'</svg>';
    return typeof C.sanitizeSvg==='function'?C.sanitizeSvg(svg):svg;
  }

  function slugId(s, fallback) {
    const x = String(s || fallback).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 40);
    return /^[A-Za-z]/.test(x) ? x : 'scene_' + x;
  }

  function toMaterial(project, options) {
    const mrdReferences = options && Array.isArray(options.mrdReferences)
      ? options.mrdReferences.filter(r => isObject(r) && (nonEmpty(r.title) || nonEmpty(r.bibliographicReference) || nonEmpty(r.reference)))
      : [];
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
        ...s.content.map(x => '- ' + x)
      ].join('\n');
      const calloutText = 'Equivalente textual: ' + s.textEquivalent +
        (s.visual && s.visual.description ? '\n\nDescrição visual: ' + s.visual.description : '');
      return {
        id: slugId(s.id, 'scene' + (i + 1)),
        type: 'visual',
        title: 'Cena ' + (i + 1) + ': ' + s.id,
        content,
        svg: sceneToSvg(s, project.film, project.metadata.title),
        callout: { kind: 'equivalente', text: calloutText }
      };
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
      schema: SCHEMA, contractVersion: '2.3',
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
        motionLabProject: C.clone(project),
        ...(mrdReferences.length ? { mrdReferences: C.clone(mrdReferences) } : {})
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
