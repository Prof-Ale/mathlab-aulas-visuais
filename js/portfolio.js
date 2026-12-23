/* Gerado automaticamente a partir de tools/*.mjs */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MathLabPortfolio = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
// Gera o portfólio (HTML em A4) a partir do diário, com checagens de privacidade e honestidade.
// Uso: node tools/portfolio.mjs diario.json [portfolio.json] [--perfil escolar|processo_seletivo|pos_graduacao]
//        [--saida portfolio.html] [--flipbook flipbook.html] [--mural mural.html] [--pdf portfolio.pdf] [--pacote pasta] [--vigiar nomes.txt]
//   --perfil: escolhe o perfil (seções, tom e limites). Vale sobre o campo "perfil" do portfolio.json.
//   --flipbook: HTML único offline para folhear (StPageFlip embutida), com índice, miniaturas e versão corrida.
//   --mural: HTML único offline com o mural por turma, colunas por bimestre e cartões do diário.
//   --pdf: PDF acessível (marcado, com estrutura, idioma e marcadores). Precisa do pacote "playwright".
//   --pacote: gera HTML, flipbook, mural e PDF numa pasta, com nomes fixos.
//   --vigiar: arquivo local com um nome de aluno por linha. Se algum aparecer em qualquer texto, NADA é gerado.
// Não valida o esquema JSON (use jsonschema/ajv). Não gera arquivo se houver achado bloqueante.

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pct = (a, n) => (n ? Math.round((100 * a) / n) : 0);
const dataBR = (iso) => String(iso).split("-").reverse().join("/");
const semAcento = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const ETAPA = { ef1: "Ensino Fundamental I", ef2: "Ensino Fundamental II", em: "Ensino Médio", tecnico: "Ensino Técnico", graduacao: "Graduação", pos: "Pós-graduação", outro: "" };
const TIPO = { aula: "Aula", avaliacao: "Avaliação", retomada: "Retomada", projeto: "Projeto", atividade_extra: "Atividade extra", outro: "Outro" };

const SECOES_ESCOLAR = ["matriz_cobertura", "linha_do_periodo", "destaques", "avaliacoes", "evolucao", "reflexao"];
/** Perfis: mudam as seções padrão, o tom dos títulos e quantas práticas em destaque aparecem por turma. */
const PERFIS = {
  escolar: { rotulo: "Portfólio escolar", destinatario: "direcao", secoes: SECOES_ESCOLAR, maxDestaques: Infinity, tituloDestaques: "Em destaque" },
  processo_seletivo: { rotulo: "Processo seletivo", destinatario: "banca", secoes: ["trajetoria", "competencias", "destaques", "evolucao", "reflexao"], maxDestaques: 3, tituloDestaques: "Práticas selecionadas" },
  pos_graduacao: { rotulo: "Pós-graduação", destinatario: "programa_pos", secoes: ["fundamentacao", "trajetoria", "destaques", "avaliacoes", "evolucao", "reflexao"], maxDestaques: Infinity, tituloDestaques: "Registros de prática analisados" },
};
const perfilDe = (cfg) => (PERFIS[cfg.perfil] ? cfg.perfil : "escolar");
/** Perfis para fora da escola sempre exigem rostos borrados, mesmo que a configuração diga o contrário. */
const exigirRostos = (cfg) => perfilDe(cfg) !== "escolar" || cfg.privacidade?.exigir_rostos_borrados !== false;
/**
 * Regra única de privacidade da foto (P01), compartilhada entre verificar()
 * e as saídas que embutem imagem. Foto com rosto só passa com rostos
 * borrados ou, quando o perfil não exige borrão, com autorização registrada.
 * Sem rosto, passa. O mural mostra todas as entradas, não só destaques,
 * então ele filtra por esta regra mesmo quando o P01 é só aviso.
 */
/**
 * Texto da biblioteca StPageFlip embutido no pacote do site pelo build
 * (tools/build-v2-umd.js injeta o conteúdo de assets/vendor/page-flip).
 * Na fonte fica vazio: o CLI lê o arquivo vendor direto. Com a biblioteca
 * embutida, o botão de baixar o flipbook funciona também abrindo o
 * aplicativo do disco, sem buscar nada pela rede.
 */
const libPageFlip = "!function(t,e){\"object\"==typeof exports&&\"undefined\"!=typeof module?e(exports):\"function\"==typeof define&&define.amd?define([\"exports\"],e):e((t=t||self).St={})}(this,(function(t){\"use strict\";class e{constructor(t,e){this.state={angle:0,area:[],position:{x:0,y:0},hardAngle:0,hardDrawingAngle:0},this.createdDensity=e,this.nowDrawingDensity=this.createdDensity,this.render=t}setDensity(t){this.createdDensity=t,this.nowDrawingDensity=t}setDrawingDensity(t){this.nowDrawingDensity=t}setPosition(t){this.state.position=t}setAngle(t){this.state.angle=t}setArea(t){this.state.area=t}setHardDrawingAngle(t){this.state.hardDrawingAngle=t}setHardAngle(t){this.state.hardAngle=t,this.state.hardDrawingAngle=t}setOrientation(t){this.orientation=t}getDrawingDensity(){return this.nowDrawingDensity}getDensity(){return this.createdDensity}getHardAngle(){return this.state.hardAngle}}class i extends e{constructor(t,e,i){super(t,i),this.image=null,this.isLoad=!1,this.loadingAngle=0,this.image=new Image,this.image.src=e}draw(t){const e=this.render.getContext(),i=this.render.convertToGlobal(this.state.position),s=this.render.getRect().pageWidth,n=this.render.getRect().height;e.save(),e.translate(i.x,i.y),e.beginPath();for(let t of this.state.area)null!==t&&(t=this.render.convertToGlobal(t),e.lineTo(t.x-i.x,t.y-i.y));e.rotate(this.state.angle),e.clip(),this.isLoad?e.drawImage(this.image,0,0,s,n):this.drawLoader(e,{x:0,y:0},s,n),e.restore()}simpleDraw(t){const e=this.render.getRect(),i=this.render.getContext(),s=e.pageWidth,n=e.height,h=1===t?e.left+e.pageWidth:e.left,r=e.top;this.isLoad?i.drawImage(this.image,h,r,s,n):this.drawLoader(i,{x:h,y:r},s,n)}drawLoader(t,e,i,s){t.beginPath(),t.strokeStyle=\"rgb(200, 200, 200)\",t.fillStyle=\"rgb(255, 255, 255)\",t.lineWidth=1,t.rect(e.x+1,e.y+1,i-1,s-1),t.stroke(),t.fill();const n={x:e.x+i/2,y:e.y+s/2};t.beginPath(),t.lineWidth=10,t.arc(n.x,n.y,20,this.loadingAngle,3*Math.PI/2+this.loadingAngle),t.stroke(),t.closePath(),this.loadingAngle+=.07,this.loadingAngle>=2*Math.PI&&(this.loadingAngle=0)}load(){this.isLoad||(this.image.onload=()=>{this.isLoad=!0})}newTemporaryCopy(){return this}getTemporaryCopy(){return this}hideTemporaryCopy(){}}class s{constructor(t,e){this.pages=[],this.currentPageIndex=0,this.currentSpreadIndex=0,this.landscapeSpread=[],this.portraitSpread=[],this.render=e,this.app=t,this.currentPageIndex=0,this.isShowCover=this.app.getSettings().showCover}destroy(){this.pages=[]}createSpread(){this.landscapeSpread=[],this.portraitSpread=[];for(let t=0;t<this.pages.length;t++)this.portraitSpread.push([t]);let t=0;this.isShowCover&&(this.pages[0].setDensity(\"hard\"),this.landscapeSpread.push([t]),t++);for(let e=t;e<this.pages.length;e+=2)e<this.pages.length-1?this.landscapeSpread.push([e,e+1]):(this.landscapeSpread.push([e]),this.pages[e].setDensity(\"hard\"))}getSpread(){return\"landscape\"===this.render.getOrientation()?this.landscapeSpread:this.portraitSpread}getSpreadIndexByPage(t){const e=this.getSpread();for(let i=0;i<e.length;i++)if(t===e[i][0]||t===e[i][1])return i;return null}getPageCount(){return this.pages.length}getPages(){return this.pages}getPage(t){if(t>=0&&t<this.pages.length)return this.pages[t];throw new Error(\"Invalid page number\")}nextBy(t){const e=this.pages.indexOf(t);return e<this.pages.length-1?this.pages[e+1]:null}prevBy(t){const e=this.pages.indexOf(t);return e>0?this.pages[e-1]:null}getFlippingPage(t){const e=this.currentSpreadIndex;if(\"portrait\"===this.render.getOrientation())return 0===t?this.pages[e].newTemporaryCopy():this.pages[e-1];{const i=0===t?this.getSpread()[e+1]:this.getSpread()[e-1];return 1===i.length||0===t?this.pages[i[0]]:this.pages[i[1]]}}getBottomPage(t){const e=this.currentSpreadIndex;if(\"portrait\"===this.render.getOrientation())return 0===t?this.pages[e+1]:this.pages[e-1];{const i=0===t?this.getSpread()[e+1]:this.getSpread()[e-1];return 1===i.length?this.pages[i[0]]:0===t?this.pages[i[1]]:this.pages[i[0]]}}showNext(){this.currentSpreadIndex<this.getSpread().length&&(this.currentSpreadIndex++,this.showSpread())}showPrev(){this.currentSpreadIndex>0&&(this.currentSpreadIndex--,this.showSpread())}getCurrentPageIndex(){return this.currentPageIndex}show(t=null){if(null===t&&(t=this.currentPageIndex),t<0||t>=this.pages.length)return;const e=this.getSpreadIndexByPage(t);null!==e&&(this.currentSpreadIndex=e,this.showSpread())}getCurrentSpreadIndex(){return this.currentSpreadIndex}setCurrentSpreadIndex(t){if(!(t>=0&&t<this.getSpread().length))throw new Error(\"Invalid page\");this.currentSpreadIndex=t}showSpread(){const t=this.getSpread()[this.currentSpreadIndex];2===t.length?(this.render.setLeftPage(this.pages[t[0]]),this.render.setRightPage(this.pages[t[1]])):\"landscape\"===this.render.getOrientation()&&t[0]===this.pages.length-1?(this.render.setLeftPage(this.pages[t[0]]),this.render.setRightPage(null)):(this.render.setLeftPage(null),this.render.setRightPage(this.pages[t[0]])),this.currentPageIndex=t[0],this.app.updatePageIndex(this.currentPageIndex)}}class n extends s{constructor(t,e,i){super(t,e),this.imagesHref=i}load(){for(const t of this.imagesHref){const e=new i(this.render,t,\"soft\");e.load(),this.pages.push(e)}this.createSpread()}}class h{static GetDistanceBetweenTwoPoint(t,e){return null===t||null===e?1/0:Math.sqrt(Math.pow(e.x-t.x,2)+Math.pow(e.y-t.y,2))}static GetSegmentLength(t){return h.GetDistanceBetweenTwoPoint(t[0],t[1])}static GetAngleBetweenTwoLine(t,e){const i=t[0].y-t[1].y,s=e[0].y-e[1].y,n=t[1].x-t[0].x,h=e[1].x-e[0].x;return Math.acos((i*s+n*h)/(Math.sqrt(i*i+n*n)*Math.sqrt(s*s+h*h)))}static PointInRect(t,e){return null===e?null:e.x>=t.left&&e.x<=t.width+t.left&&e.y>=t.top&&e.y<=t.top+t.height?e:null}static GetRotatedPoint(t,e,i){return{x:t.x*Math.cos(i)+t.y*Math.sin(i)+e.x,y:t.y*Math.cos(i)-t.x*Math.sin(i)+e.y}}static LimitPointToCircle(t,e,i){if(h.GetDistanceBetweenTwoPoint(t,i)<=e)return i;const s=t.x,n=t.y,r=i.x,o=i.y;let a=Math.sqrt(Math.pow(e,2)*Math.pow(s-r,2)/(Math.pow(s-r,2)+Math.pow(n-o,2)))+s;i.x<0&&(a*=-1);let g=(a-s)*(n-o)/(s-r)+n;return s-r+n===0&&(g=e),{x:a,y:g}}static GetIntersectBetweenTwoSegment(t,e,i){return h.PointInRect(t,h.GetIntersectBeetwenTwoLine(e,i))}static GetIntersectBeetwenTwoLine(t,e){const i=t[0].y-t[1].y,s=e[0].y-e[1].y,n=t[1].x-t[0].x,h=e[1].x-e[0].x,r=t[0].x*t[1].y-t[1].x*t[0].y,o=e[0].x*e[1].y-e[1].x*e[0].y,a=i*o-s*r,g=n*o-h*r,l=-(r*h-o*n)/(i*h-s*n),d=-(i*o-s*r)/(i*h-s*n);if(isFinite(l)&&isFinite(d))return{x:l,y:d};if(Math.abs(a-g)<.1)throw new Error(\"Segment included\");return null}static GetCordsFromTwoPoint(t,e){const i=Math.abs(t.x-e.x),s=Math.abs(t.y-e.y),n=Math.max(i,s),h=[t];function r(t,e,i,s,n){return e>t?t+n*(i/s):e<t?t-n*(i/s):t}for(let o=1;o<=n;o+=1)h.push({x:r(t.x,e.x,i,n,o),y:r(t.y,e.y,s,n,o)});return h}}class r extends e{constructor(t,e,i){super(t,i),this.copiedElement=null,this.temporaryCopy=null,this.isLoad=!1,this.element=e,this.element.classList.add(\"stf__item\"),this.element.classList.add(\"--\"+i)}newTemporaryCopy(){return\"hard\"===this.nowDrawingDensity?this:(null===this.temporaryCopy&&(this.copiedElement=this.element.cloneNode(!0),this.element.parentElement.appendChild(this.copiedElement),this.temporaryCopy=new r(this.render,this.copiedElement,this.nowDrawingDensity)),this.getTemporaryCopy())}getTemporaryCopy(){return this.temporaryCopy}hideTemporaryCopy(){null!==this.temporaryCopy&&(this.copiedElement.remove(),this.copiedElement=null,this.temporaryCopy=null)}draw(t){const e=t||this.nowDrawingDensity,i=this.render.convertToGlobal(this.state.position),s=this.render.getRect().pageWidth,n=this.render.getRect().height;this.element.classList.remove(\"--simple\");const h=`\\n            display: block;\\n            z-index: ${this.element.style.zIndex};\\n            left: 0;\\n            top: 0;\\n            width: ${s}px;\\n            height: ${n}px;\\n        `;\"hard\"===e?this.drawHard(h):this.drawSoft(i,h)}drawHard(t=\"\"){const e=this.render.getRect().left+this.render.getRect().width/2,i=this.state.hardDrawingAngle,s=t+\"\\n                backface-visibility: hidden;\\n                -webkit-backface-visibility: hidden;\\n                clip-path: none;\\n                -webkit-clip-path: none;\\n            \"+(0===this.orientation?`transform-origin: ${this.render.getRect().pageWidth}px 0; \\n                   transform: translate3d(0, 0, 0) rotateY(${i}deg);`:`transform-origin: 0 0; \\n                   transform: translate3d(${e}px, 0, 0) rotateY(${i}deg);`);this.element.style.cssText=s}drawSoft(t,e=\"\"){let i=\"polygon( \";for(const t of this.state.area)if(null!==t){let e=1===this.render.getDirection()?{x:-t.x+this.state.position.x,y:t.y-this.state.position.y}:{x:t.x-this.state.position.x,y:t.y-this.state.position.y};e=h.GetRotatedPoint(e,{x:0,y:0},this.state.angle),i+=e.x+\"px \"+e.y+\"px, \"}i=i.slice(0,-2),i+=\")\";const s=e+`transform-origin: 0 0; clip-path: ${i}; -webkit-clip-path: ${i};`+(this.render.isSafari()&&0===this.state.angle?`transform: translate(${t.x}px, ${t.y}px);`:`transform: translate3d(${t.x}px, ${t.y}px, 0) rotate(${this.state.angle}rad);`);this.element.style.cssText=s}simpleDraw(t){const e=this.render.getRect(),i=e.pageWidth,s=e.height,n=1===t?e.left+e.pageWidth:e.left,h=e.top;this.element.classList.add(\"--simple\"),this.element.style.cssText=`\\n            position: absolute; \\n            display: block; \\n            height: ${s}px; \\n            left: ${n}px; \\n            top: ${h}px; \\n            width: ${i}px; \\n            z-index: ${this.render.getSettings().startZIndex+1};`}getElement(){return this.element}load(){this.isLoad=!0}setOrientation(t){super.setOrientation(t),this.element.classList.remove(\"--left\",\"--right\"),this.element.classList.add(1===t?\"--right\":\"--left\")}setDrawingDensity(t){this.element.classList.remove(\"--soft\",\"--hard\"),this.element.classList.add(\"--\"+t),super.setDrawingDensity(t)}}class o extends s{constructor(t,e,i,s){super(t,e),this.element=i,this.pagesElement=s}load(){for(const t of this.pagesElement){const e=new r(this.render,t,\"hard\"===t.dataset.density?\"hard\":\"soft\");e.load(),this.pages.push(e)}this.createSpread()}}class a{constructor(t,e,i,s){this.direction=t,this.corner=e,this.topIntersectPoint=null,this.sideIntersectPoint=null,this.bottomIntersectPoint=null,this.pageWidth=parseInt(i,10),this.pageHeight=parseInt(s,10)}calc(t){try{return this.position=this.calcAngleAndPosition(t),this.calculateIntersectPoint(this.position),!0}catch(t){return!1}}getFlippingClipArea(){const t=[];let e=!1;return t.push(this.rect.topLeft),t.push(this.topIntersectPoint),null===this.sideIntersectPoint?e=!0:(t.push(this.sideIntersectPoint),null===this.bottomIntersectPoint&&(e=!1)),t.push(this.bottomIntersectPoint),(e||\"bottom\"===this.corner)&&t.push(this.rect.bottomLeft),t}getBottomClipArea(){const t=[];return t.push(this.topIntersectPoint),\"top\"===this.corner?t.push({x:this.pageWidth,y:0}):(null!==this.topIntersectPoint&&t.push({x:this.pageWidth,y:0}),t.push({x:this.pageWidth,y:this.pageHeight})),null!==this.sideIntersectPoint?h.GetDistanceBetweenTwoPoint(this.sideIntersectPoint,this.topIntersectPoint)>=10&&t.push(this.sideIntersectPoint):\"top\"===this.corner&&t.push({x:this.pageWidth,y:this.pageHeight}),t.push(this.bottomIntersectPoint),t.push(this.topIntersectPoint),t}getAngle(){return 0===this.direction?-this.angle:this.angle}getRect(){return this.rect}getPosition(){return this.position}getActiveCorner(){return 0===this.direction?this.rect.topLeft:this.rect.topRight}getDirection(){return this.direction}getFlippingProgress(){return Math.abs((this.position.x-this.pageWidth)/(2*this.pageWidth)*100)}getCorner(){return this.corner}getBottomPagePosition(){return 1===this.direction?{x:this.pageWidth,y:0}:{x:0,y:0}}getShadowStartPoint(){return\"top\"===this.corner?this.topIntersectPoint:null!==this.sideIntersectPoint?this.sideIntersectPoint:this.topIntersectPoint}getShadowAngle(){const t=h.GetAngleBetweenTwoLine(this.getSegmentToShadowLine(),[{x:0,y:0},{x:this.pageWidth,y:0}]);return 0===this.direction?t:Math.PI-t}calcAngleAndPosition(t){let e=t;if(this.updateAngleAndGeometry(e),e=\"top\"===this.corner?this.checkPositionAtCenterLine(e,{x:0,y:0},{x:0,y:this.pageHeight}):this.checkPositionAtCenterLine(e,{x:0,y:this.pageHeight},{x:0,y:0}),Math.abs(e.x-this.pageWidth)<1&&Math.abs(e.y)<1)throw new Error(\"Point is too small\");return e}updateAngleAndGeometry(t){this.angle=this.calculateAngle(t),this.rect=this.getPageRect(t)}calculateAngle(t){const e=this.pageWidth-t.x+1,i=\"bottom\"===this.corner?this.pageHeight-t.y:t.y;let s=2*Math.acos(e/Math.sqrt(i*i+e*e));i<0&&(s=-s);const n=Math.PI-s;if(!isFinite(s)||n>=0&&n<.003)throw new Error(\"The G point is too small\");return\"bottom\"===this.corner&&(s=-s),s}getPageRect(t){return\"top\"===this.corner?this.getRectFromBasePoint([{x:0,y:0},{x:this.pageWidth,y:0},{x:0,y:this.pageHeight},{x:this.pageWidth,y:this.pageHeight}],t):this.getRectFromBasePoint([{x:0,y:-this.pageHeight},{x:this.pageWidth,y:-this.pageHeight},{x:0,y:0},{x:this.pageWidth,y:0}],t)}getRectFromBasePoint(t,e){return{topLeft:this.getRotatedPoint(t[0],e),topRight:this.getRotatedPoint(t[1],e),bottomLeft:this.getRotatedPoint(t[2],e),bottomRight:this.getRotatedPoint(t[3],e)}}getRotatedPoint(t,e){return{x:t.x*Math.cos(this.angle)+t.y*Math.sin(this.angle)+e.x,y:t.y*Math.cos(this.angle)-t.x*Math.sin(this.angle)+e.y}}calculateIntersectPoint(t){const e={left:-1,top:-1,width:this.pageWidth+2,height:this.pageHeight+2};\"top\"===this.corner?(this.topIntersectPoint=h.GetIntersectBetweenTwoSegment(e,[t,this.rect.topRight],[{x:0,y:0},{x:this.pageWidth,y:0}]),this.sideIntersectPoint=h.GetIntersectBetweenTwoSegment(e,[t,this.rect.bottomLeft],[{x:this.pageWidth,y:0},{x:this.pageWidth,y:this.pageHeight}]),this.bottomIntersectPoint=h.GetIntersectBetweenTwoSegment(e,[this.rect.bottomLeft,this.rect.bottomRight],[{x:0,y:this.pageHeight},{x:this.pageWidth,y:this.pageHeight}])):(this.topIntersectPoint=h.GetIntersectBetweenTwoSegment(e,[this.rect.topLeft,this.rect.topRight],[{x:0,y:0},{x:this.pageWidth,y:0}]),this.sideIntersectPoint=h.GetIntersectBetweenTwoSegment(e,[t,this.rect.topLeft],[{x:this.pageWidth,y:0},{x:this.pageWidth,y:this.pageHeight}]),this.bottomIntersectPoint=h.GetIntersectBetweenTwoSegment(e,[this.rect.bottomLeft,this.rect.bottomRight],[{x:0,y:this.pageHeight},{x:this.pageWidth,y:this.pageHeight}]))}checkPositionAtCenterLine(t,e,i){let s=t;const n=h.LimitPointToCircle(e,this.pageWidth,s);s!==n&&(s=n,this.updateAngleAndGeometry(s));const r=Math.sqrt(Math.pow(this.pageWidth,2)+Math.pow(this.pageHeight,2));let o=this.rect.bottomRight,a=this.rect.topLeft;if(\"bottom\"===this.corner&&(o=this.rect.topRight,a=this.rect.bottomLeft),o.x<=0){const t=h.LimitPointToCircle(i,r,a);t!==s&&(s=t,this.updateAngleAndGeometry(s))}return s}getSegmentToShadowLine(){const t=this.getShadowStartPoint();return[t,t!==this.sideIntersectPoint&&null!==this.sideIntersectPoint?this.sideIntersectPoint:this.bottomIntersectPoint]}}class g{constructor(t,e){this.flippingPage=null,this.bottomPage=null,this.calc=null,this.state=\"read\",this.render=t,this.app=e}fold(t){this.setState(\"user_fold\"),null===this.calc&&this.start(t),this.do(this.render.convertToPage(t))}flip(t){if(this.app.getSettings().disableFlipByClick&&!this.isPointOnCorners(t))return;if(null!==this.calc&&this.render.finishAnimation(),!this.start(t))return;const e=this.getBoundsRect();this.setState(\"flipping\");const i=e.height/10,s=\"bottom\"===this.calc.getCorner()?e.height-i:i,n=\"bottom\"===this.calc.getCorner()?e.height:0;this.calc.calc({x:e.pageWidth-i,y:s}),this.animateFlippingTo({x:e.pageWidth-i,y:s},{x:-e.pageWidth,y:n},!0)}start(t){this.reset();const e=this.render.convertToBook(t),i=this.getBoundsRect(),s=this.getDirectionByPoint(e),n=e.y>=i.height/2?\"bottom\":\"top\";if(!this.checkDirection(s))return!1;try{if(this.flippingPage=this.app.getPageCollection().getFlippingPage(s),this.bottomPage=this.app.getPageCollection().getBottomPage(s),\"landscape\"===this.render.getOrientation())if(1===s){const t=this.app.getPageCollection().nextBy(this.flippingPage);null!==t&&this.flippingPage.getDensity()!==t.getDensity()&&(this.flippingPage.setDrawingDensity(\"hard\"),t.setDrawingDensity(\"hard\"))}else{const t=this.app.getPageCollection().prevBy(this.flippingPage);null!==t&&this.flippingPage.getDensity()!==t.getDensity()&&(this.flippingPage.setDrawingDensity(\"hard\"),t.setDrawingDensity(\"hard\"))}return this.render.setDirection(s),this.calc=new a(s,n,i.pageWidth.toString(10),i.height.toString(10)),!0}catch(t){return!1}}do(t){if(null!==this.calc&&this.calc.calc(t)){const t=this.calc.getFlippingProgress();this.bottomPage.setArea(this.calc.getBottomClipArea()),this.bottomPage.setPosition(this.calc.getBottomPagePosition()),this.bottomPage.setAngle(0),this.bottomPage.setHardAngle(0),this.flippingPage.setArea(this.calc.getFlippingClipArea()),this.flippingPage.setPosition(this.calc.getActiveCorner()),this.flippingPage.setAngle(this.calc.getAngle()),0===this.calc.getDirection()?this.flippingPage.setHardAngle(90*(200-2*t)/100):this.flippingPage.setHardAngle(-90*(200-2*t)/100),this.render.setPageRect(this.calc.getRect()),this.render.setBottomPage(this.bottomPage),this.render.setFlippingPage(this.flippingPage),this.render.setShadowData(this.calc.getShadowStartPoint(),this.calc.getShadowAngle(),t,this.calc.getDirection())}}flipToPage(t,e){const i=this.app.getPageCollection().getCurrentSpreadIndex(),s=this.app.getPageCollection().getSpreadIndexByPage(t);try{s>i&&(this.app.getPageCollection().setCurrentSpreadIndex(s-1),this.flipNext(e)),s<i&&(this.app.getPageCollection().setCurrentSpreadIndex(s+1),this.flipPrev(e))}catch(t){}}flipNext(t){this.flip({x:this.render.getRect().left+2*this.render.getRect().pageWidth-10,y:\"top\"===t?1:this.render.getRect().height-2})}flipPrev(t){this.flip({x:10,y:\"top\"===t?1:this.render.getRect().height-2})}stopMove(){if(null===this.calc)return;const t=this.calc.getPosition(),e=this.getBoundsRect(),i=\"bottom\"===this.calc.getCorner()?e.height:0;t.x<=0?this.animateFlippingTo(t,{x:-e.pageWidth,y:i},!0):this.animateFlippingTo(t,{x:e.pageWidth,y:i},!1)}showCorner(t){if(!this.checkState(\"read\",\"fold_corner\"))return;const e=this.getBoundsRect(),i=e.pageWidth;if(this.isPointOnCorners(t))if(null===this.calc){if(!this.start(t))return;this.setState(\"fold_corner\"),this.calc.calc({x:i-1,y:1});const s=50,n=\"bottom\"===this.calc.getCorner()?e.height-1:1,h=\"bottom\"===this.calc.getCorner()?e.height-s:s;this.animateFlippingTo({x:i-1,y:n},{x:i-s,y:h},!1,!1)}else this.do(this.render.convertToPage(t));else this.setState(\"read\"),this.render.finishAnimation(),this.stopMove()}animateFlippingTo(t,e,i,s=!0){const n=h.GetCordsFromTwoPoint(t,e),r=[];for(const t of n)r.push(()=>this.do(t));const o=this.getAnimationDuration(n.length);this.render.startAnimation(r,o,()=>{this.calc&&(i&&(1===this.calc.getDirection()?this.app.turnToPrevPage():this.app.turnToNextPage()),s&&(this.render.setBottomPage(null),this.render.setFlippingPage(null),this.render.clearShadow(),this.setState(\"read\"),this.reset()))})}getCalculation(){return this.calc}getState(){return this.state}setState(t){this.state!==t&&(this.app.updateState(t),this.state=t)}getDirectionByPoint(t){const e=this.getBoundsRect();if(\"portrait\"===this.render.getOrientation()){if(t.x-e.pageWidth<=e.width/5)return 1}else if(t.x<e.width/2)return 1;return 0}getAnimationDuration(t){const e=this.app.getSettings().flippingTime;return t>=1e3?e:t/1e3*e}checkDirection(t){return 0===t?this.app.getCurrentPageIndex()<this.app.getPageCount()-1:this.app.getCurrentPageIndex()>=1}reset(){this.calc=null,this.flippingPage=null,this.bottomPage=null}getBoundsRect(){return this.render.getRect()}checkState(...t){for(const e of t)if(this.state===e)return!0;return!1}isPointOnCorners(t){const e=this.getBoundsRect(),i=e.pageWidth,s=Math.sqrt(Math.pow(i,2)+Math.pow(e.height,2))/5,n=this.render.convertToBook(t);return n.x>0&&n.y>0&&n.x<e.width&&n.y<e.height&&(n.x<s||n.x>e.width-s)&&(n.y<s||n.y>e.height-s)}}class l{constructor(t,e){this.leftPage=null,this.rightPage=null,this.flippingPage=null,this.bottomPage=null,this.direction=null,this.orientation=null,this.shadow=null,this.animation=null,this.pageRect=null,this.boundsRect=null,this.timer=0,this.safari=!1,this.setting=e,this.app=t;const i=new RegExp(\"Version\\\\/[\\\\d\\\\.]+.*Safari/\");this.safari=null!==i.exec(window.navigator.userAgent)}render(t){if(null!==this.animation){const e=Math.round((t-this.animation.startedAt)/this.animation.durationFrame);e<this.animation.frames.length?this.animation.frames[e]():(this.animation.onAnimateEnd(),this.animation=null)}this.timer=t,this.drawFrame()}start(){this.update();const t=e=>{this.render(e),requestAnimationFrame(t)};requestAnimationFrame(t)}startAnimation(t,e,i){this.finishAnimation(),this.animation={frames:t,duration:e,durationFrame:e/t.length,onAnimateEnd:i,startedAt:this.timer}}finishAnimation(){null!==this.animation&&(this.animation.frames[this.animation.frames.length-1](),null!==this.animation.onAnimateEnd&&this.animation.onAnimateEnd()),this.animation=null}update(){this.boundsRect=null;const t=this.calculateBoundsRect();this.orientation!==t&&(this.orientation=t,this.app.updateOrientation(t))}calculateBoundsRect(){let t=\"landscape\";const e=this.getBlockWidth(),i=e/2,s=this.getBlockHeight()/2,n=this.setting.width/this.setting.height;let h=this.setting.width,r=this.setting.height,o=i-h;return\"stretch\"===this.setting.size?(e<2*this.setting.minWidth&&this.app.getSettings().usePortrait&&(t=\"portrait\"),h=\"portrait\"===t?this.getBlockWidth():this.getBlockWidth()/2,h>this.setting.maxWidth&&(h=this.setting.maxWidth),r=h/n,r>this.getBlockHeight()&&(r=this.getBlockHeight(),h=r*n),o=\"portrait\"===t?i-h/2-h:i-h):e<2*h&&this.app.getSettings().usePortrait&&(t=\"portrait\",o=i-h/2-h),this.boundsRect={left:o,top:s-r/2,width:2*h,height:r,pageWidth:h},t}setShadowData(t,e,i,s){if(!this.app.getSettings().drawShadow)return;const n=100*this.getSettings().maxShadowOpacity;this.shadow={pos:t,angle:e,width:3*this.getRect().pageWidth/4*i/100,opacity:(100-i)*n/100/100,direction:s,progress:2*i}}clearShadow(){this.shadow=null}getBlockWidth(){return this.app.getUI().getDistElement().offsetWidth}getBlockHeight(){return this.app.getUI().getDistElement().offsetHeight}getDirection(){return this.direction}getRect(){return null===this.boundsRect&&this.calculateBoundsRect(),this.boundsRect}getSettings(){return this.app.getSettings()}getOrientation(){return this.orientation}setPageRect(t){this.pageRect=t}setDirection(t){this.direction=t}setRightPage(t){null!==t&&t.setOrientation(1),this.rightPage=t}setLeftPage(t){null!==t&&t.setOrientation(0),this.leftPage=t}setBottomPage(t){null!==t&&t.setOrientation(1===this.direction?0:1),this.bottomPage=t}setFlippingPage(t){null!==t&&t.setOrientation(0===this.direction&&\"portrait\"!==this.orientation?0:1),this.flippingPage=t}convertToBook(t){const e=this.getRect();return{x:t.x-e.left,y:t.y-e.top}}isSafari(){return this.safari}convertToPage(t,e){e||(e=this.direction);const i=this.getRect();return{x:0===e?t.x-i.left-i.width/2:i.width/2-t.x+i.left,y:t.y-i.top}}convertToGlobal(t,e){if(e||(e=this.direction),null==t)return null;const i=this.getRect();return{x:0===e?t.x+i.left+i.width/2:i.width/2-t.x+i.left,y:t.y+i.top}}convertRectToGlobal(t,e){return e||(e=this.direction),{topLeft:this.convertToGlobal(t.topLeft,e),topRight:this.convertToGlobal(t.topRight,e),bottomLeft:this.convertToGlobal(t.bottomLeft,e),bottomRight:this.convertToGlobal(t.bottomRight,e)}}}class d extends l{constructor(t,e,i){super(t,e),this.canvas=i,this.ctx=i.getContext(\"2d\")}getContext(){return this.ctx}reload(){}drawFrame(){this.clear(),\"portrait\"!==this.orientation&&null!=this.leftPage&&this.leftPage.simpleDraw(0),null!=this.rightPage&&this.rightPage.simpleDraw(1),null!=this.bottomPage&&this.bottomPage.draw(),this.drawBookShadow(),null!=this.flippingPage&&this.flippingPage.draw(),null!=this.shadow&&(this.drawOuterShadow(),this.drawInnerShadow());const t=this.getRect();\"portrait\"===this.orientation&&(this.ctx.beginPath(),this.ctx.rect(t.left+t.pageWidth,t.top,t.width,t.height),this.ctx.clip())}drawBookShadow(){const t=this.getRect();this.ctx.save(),this.ctx.beginPath();const e=t.width/20;this.ctx.rect(t.left,t.top,t.width,t.height);const i={x:t.left+t.width/2-e/2,y:0};this.ctx.translate(i.x,i.y);const s=this.ctx.createLinearGradient(0,0,e,0);s.addColorStop(0,\"rgba(0, 0, 0, 0)\"),s.addColorStop(.4,\"rgba(0, 0, 0, 0.2)\"),s.addColorStop(.49,\"rgba(0, 0, 0, 0.1)\"),s.addColorStop(.5,\"rgba(0, 0, 0, 0.5)\"),s.addColorStop(.51,\"rgba(0, 0, 0, 0.4)\"),s.addColorStop(1,\"rgba(0, 0, 0, 0)\"),this.ctx.clip(),this.ctx.fillStyle=s,this.ctx.fillRect(0,0,e,2*t.height),this.ctx.restore()}drawOuterShadow(){const t=this.getRect();this.ctx.save(),this.ctx.beginPath(),this.ctx.rect(t.left,t.top,t.width,t.height);const e=this.convertToGlobal({x:this.shadow.pos.x,y:this.shadow.pos.y});this.ctx.translate(e.x,e.y),this.ctx.rotate(Math.PI+this.shadow.angle+Math.PI/2);const i=this.ctx.createLinearGradient(0,0,this.shadow.width,0);0===this.shadow.direction?(this.ctx.translate(0,-100),i.addColorStop(0,\"rgba(0, 0, 0, \"+this.shadow.opacity+\")\"),i.addColorStop(1,\"rgba(0, 0, 0, 0)\")):(this.ctx.translate(-this.shadow.width,-100),i.addColorStop(0,\"rgba(0, 0, 0, 0)\"),i.addColorStop(1,\"rgba(0, 0, 0, \"+this.shadow.opacity+\")\")),this.ctx.clip(),this.ctx.fillStyle=i,this.ctx.fillRect(0,0,this.shadow.width,2*t.height),this.ctx.restore()}drawInnerShadow(){const t=this.getRect();this.ctx.save(),this.ctx.beginPath();const e=this.convertToGlobal({x:this.shadow.pos.x,y:this.shadow.pos.y}),i=this.convertRectToGlobal(this.pageRect);this.ctx.moveTo(i.topLeft.x,i.topLeft.y),this.ctx.lineTo(i.topRight.x,i.topRight.y),this.ctx.lineTo(i.bottomRight.x,i.bottomRight.y),this.ctx.lineTo(i.bottomLeft.x,i.bottomLeft.y),this.ctx.translate(e.x,e.y),this.ctx.rotate(Math.PI+this.shadow.angle+Math.PI/2);const s=3*this.shadow.width/4,n=this.ctx.createLinearGradient(0,0,s,0);0===this.shadow.direction?(this.ctx.translate(-s,-100),n.addColorStop(1,\"rgba(0, 0, 0, \"+this.shadow.opacity+\")\"),n.addColorStop(.9,\"rgba(0, 0, 0, 0.05)\"),n.addColorStop(.7,\"rgba(0, 0, 0, \"+this.shadow.opacity+\")\"),n.addColorStop(0,\"rgba(0, 0, 0, 0)\")):(this.ctx.translate(0,-100),n.addColorStop(0,\"rgba(0, 0, 0, \"+this.shadow.opacity+\")\"),n.addColorStop(.1,\"rgba(0, 0, 0, 0.05)\"),n.addColorStop(.3,\"rgba(0, 0, 0, \"+this.shadow.opacity+\")\"),n.addColorStop(1,\"rgba(0, 0, 0, 0)\")),this.ctx.clip(),this.ctx.fillStyle=n,this.ctx.fillRect(0,0,s,2*t.height),this.ctx.restore()}clear(){this.ctx.fillStyle=\"white\",this.ctx.fillRect(0,0,this.canvas.width,this.canvas.height)}}class p{constructor(t,e,i){this.touchPoint=null,this.swipeTimeout=250,this.onResize=()=>{this.update()},this.onMouseDown=t=>{if(this.checkTarget(t.target)){const e=this.getMousePos(t.clientX,t.clientY);this.app.startUserTouch(e),t.preventDefault()}},this.onTouchStart=t=>{if(this.checkTarget(t.target)&&t.changedTouches.length>0){const e=t.changedTouches[0],i=this.getMousePos(e.clientX,e.clientY);this.touchPoint={point:i,time:Date.now()},setTimeout(()=>{null!==this.touchPoint&&this.app.startUserTouch(i)},this.swipeTimeout),this.app.getSettings().mobileScrollSupport||t.preventDefault()}},this.onMouseUp=t=>{const e=this.getMousePos(t.clientX,t.clientY);this.app.userStop(e)},this.onMouseMove=t=>{const e=this.getMousePos(t.clientX,t.clientY);this.app.userMove(e,!1)},this.onTouchMove=t=>{if(t.changedTouches.length>0){const e=t.changedTouches[0],i=this.getMousePos(e.clientX,e.clientY);this.app.getSettings().mobileScrollSupport?(null!==this.touchPoint&&(Math.abs(this.touchPoint.point.x-i.x)>10||\"read\"!==this.app.getState())&&t.cancelable&&this.app.userMove(i,!0),\"read\"!==this.app.getState()&&t.preventDefault()):this.app.userMove(i,!0)}},this.onTouchEnd=t=>{if(t.changedTouches.length>0){const e=t.changedTouches[0],i=this.getMousePos(e.clientX,e.clientY);let s=!1;if(null!==this.touchPoint){const t=i.x-this.touchPoint.point.x,e=Math.abs(i.y-this.touchPoint.point.y);Math.abs(t)>this.swipeDistance&&e<2*this.swipeDistance&&Date.now()-this.touchPoint.time<this.swipeTimeout&&(t>0?this.app.flipPrev(this.touchPoint.point.y<this.app.getRender().getRect().height/2?\"top\":\"bottom\"):this.app.flipNext(this.touchPoint.point.y<this.app.getRender().getRect().height/2?\"top\":\"bottom\"),s=!0),this.touchPoint=null}this.app.userStop(i,s)}},this.parentElement=t,t.classList.add(\"stf__parent\"),t.insertAdjacentHTML(\"afterbegin\",'<div class=\"stf__wrapper\"></div>'),this.wrapper=t.querySelector(\".stf__wrapper\"),this.app=e;const s=this.app.getSettings().usePortrait?1:2;t.style.minWidth=i.minWidth*s+\"px\",t.style.minHeight=i.minHeight+\"px\",\"fixed\"===i.size&&(t.style.minWidth=i.width*s+\"px\",t.style.minHeight=i.height+\"px\"),i.autoSize&&(t.style.width=\"100%\",t.style.maxWidth=2*i.maxWidth+\"px\"),t.style.display=\"block\",window.addEventListener(\"resize\",this.onResize,!1),this.swipeDistance=i.swipeDistance}destroy(){this.app.getSettings().useMouseEvents&&this.removeHandlers(),this.distElement.remove(),this.wrapper.remove()}getDistElement(){return this.distElement}getWrapper(){return this.wrapper}setOrientationStyle(t){this.wrapper.classList.remove(\"--portrait\",\"--landscape\"),\"portrait\"===t?(this.app.getSettings().autoSize&&(this.wrapper.style.paddingBottom=this.app.getSettings().height/this.app.getSettings().width*100+\"%\"),this.wrapper.classList.add(\"--portrait\")):(this.app.getSettings().autoSize&&(this.wrapper.style.paddingBottom=this.app.getSettings().height/(2*this.app.getSettings().width)*100+\"%\"),this.wrapper.classList.add(\"--landscape\")),this.update()}removeHandlers(){window.removeEventListener(\"resize\",this.onResize),this.distElement.removeEventListener(\"mousedown\",this.onMouseDown),this.distElement.removeEventListener(\"touchstart\",this.onTouchStart),window.removeEventListener(\"mousemove\",this.onMouseMove),window.removeEventListener(\"touchmove\",this.onTouchMove),window.removeEventListener(\"mouseup\",this.onMouseUp),window.removeEventListener(\"touchend\",this.onTouchEnd)}setHandlers(){window.addEventListener(\"resize\",this.onResize,!1),this.app.getSettings().useMouseEvents&&(this.distElement.addEventListener(\"mousedown\",this.onMouseDown),this.distElement.addEventListener(\"touchstart\",this.onTouchStart),window.addEventListener(\"mousemove\",this.onMouseMove),window.addEventListener(\"touchmove\",this.onTouchMove,{passive:!this.app.getSettings().mobileScrollSupport}),window.addEventListener(\"mouseup\",this.onMouseUp),window.addEventListener(\"touchend\",this.onTouchEnd))}getMousePos(t,e){const i=this.distElement.getBoundingClientRect();return{x:t-i.left,y:e-i.top}}checkTarget(t){return!this.app.getSettings().clickEventForward||![\"a\",\"button\"].includes(t.tagName.toLowerCase())}}class c extends p{constructor(t,e,i,s){super(t,e,i),this.wrapper.insertAdjacentHTML(\"afterbegin\",'<div class=\"stf__block\"></div>'),this.distElement=t.querySelector(\".stf__block\"),this.items=s;for(const t of s)this.distElement.appendChild(t);this.setHandlers()}clear(){for(const t of this.items)this.parentElement.appendChild(t)}updateItems(t){this.removeHandlers(),this.distElement.innerHTML=\"\";for(const e of t)this.distElement.appendChild(e);this.items=t,this.setHandlers()}update(){this.app.getRender().update()}}class u extends p{constructor(t,e,i){super(t,e,i),this.wrapper.innerHTML='<canvas class=\"stf__canvas\"></canvas>',this.canvas=t.querySelectorAll(\"canvas\")[0],this.distElement=this.canvas,this.resizeCanvas(),this.setHandlers()}resizeCanvas(){const t=getComputedStyle(this.canvas),e=parseInt(t.getPropertyValue(\"width\"),10),i=parseInt(t.getPropertyValue(\"height\"),10);this.canvas.width=e,this.canvas.height=i}getCanvas(){return this.canvas}update(){this.resizeCanvas(),this.app.getRender().update()}}class w extends l{constructor(t,e,i){super(t,e),this.outerShadow=null,this.innerShadow=null,this.hardShadow=null,this.hardInnerShadow=null,this.element=i,this.createShadows()}createShadows(){this.element.insertAdjacentHTML(\"beforeend\",'<div class=\"stf__outerShadow\"></div>\\n             <div class=\"stf__innerShadow\"></div>\\n             <div class=\"stf__hardShadow\"></div>\\n             <div class=\"stf__hardInnerShadow\"></div>'),this.outerShadow=this.element.querySelector(\".stf__outerShadow\"),this.innerShadow=this.element.querySelector(\".stf__innerShadow\"),this.hardShadow=this.element.querySelector(\".stf__hardShadow\"),this.hardInnerShadow=this.element.querySelector(\".stf__hardInnerShadow\")}clearShadow(){super.clearShadow(),this.outerShadow.style.cssText=\"display: none\",this.innerShadow.style.cssText=\"display: none\",this.hardShadow.style.cssText=\"display: none\",this.hardInnerShadow.style.cssText=\"display: none\"}reload(){this.element.querySelector(\".stf__outerShadow\")||this.createShadows()}drawHardInnerShadow(){const t=this.getRect(),e=this.shadow.progress>100?200-this.shadow.progress:this.shadow.progress;let i=(100-e)*(2.5*t.pageWidth)/100+20;i>t.pageWidth&&(i=t.pageWidth);let s=`\\n            display: block;\\n            z-index: ${(this.getSettings().startZIndex+5).toString(10)};\\n            width: ${i}px;\\n            height: ${t.height}px;\\n            background: linear-gradient(to right,\\n                rgba(0, 0, 0, ${this.shadow.opacity*e/100}) 5%,\\n                rgba(0, 0, 0, 0) 100%);\\n            left: ${t.left+t.width/2}px;\\n            transform-origin: 0 0;\\n        `;s+=0===this.getDirection()&&this.shadow.progress>100||1===this.getDirection()&&this.shadow.progress<=100?\"transform: translate3d(0, 0, 0);\":\"transform: translate3d(0, 0, 0) rotateY(180deg);\",this.hardInnerShadow.style.cssText=s}drawHardOuterShadow(){const t=this.getRect();let e=(100-(this.shadow.progress>100?200-this.shadow.progress:this.shadow.progress))*(2.5*t.pageWidth)/100+20;e>t.pageWidth&&(e=t.pageWidth);let i=`\\n            display: block;\\n            z-index: ${(this.getSettings().startZIndex+4).toString(10)};\\n            width: ${e}px;\\n            height: ${t.height}px;\\n            background: linear-gradient(to left, rgba(0, 0, 0, ${this.shadow.opacity}) 5%, rgba(0, 0, 0, 0) 100%);\\n            left: ${t.left+t.width/2}px;\\n            transform-origin: 0 0;\\n        `;i+=0===this.getDirection()&&this.shadow.progress>100||1===this.getDirection()&&this.shadow.progress<=100?\"transform: translate3d(0, 0, 0) rotateY(180deg);\":\"transform: translate3d(0, 0, 0);\",this.hardShadow.style.cssText=i}drawInnerShadow(){const t=this.getRect(),e=3*this.shadow.width/4,i=0===this.getDirection()?e:0,s=0===this.getDirection()?\"to left\":\"to right\",n=this.convertToGlobal(this.shadow.pos),r=this.shadow.angle+3*Math.PI/2,o=[this.pageRect.topLeft,this.pageRect.topRight,this.pageRect.bottomRight,this.pageRect.bottomLeft];let a=\"polygon( \";for(const t of o){let e=1===this.getDirection()?{x:-t.x+this.shadow.pos.x,y:t.y-this.shadow.pos.y}:{x:t.x-this.shadow.pos.x,y:t.y-this.shadow.pos.y};e=h.GetRotatedPoint(e,{x:i,y:100},r),a+=e.x+\"px \"+e.y+\"px, \"}a=a.slice(0,-2),a+=\")\";const g=`\\n            display: block;\\n            z-index: ${(this.getSettings().startZIndex+10).toString(10)};\\n            width: ${e}px;\\n            height: ${2*t.height}px;\\n            background: linear-gradient(${s},\\n                rgba(0, 0, 0, ${this.shadow.opacity}) 5%,\\n                rgba(0, 0, 0, 0.05) 15%,\\n                rgba(0, 0, 0, ${this.shadow.opacity}) 35%,\\n                rgba(0, 0, 0, 0) 100%);\\n            transform-origin: ${i}px 100px;\\n            transform: translate3d(${n.x-i}px, ${n.y-100}px, 0) rotate(${r}rad);\\n            clip-path: ${a};\\n            -webkit-clip-path: ${a};\\n        `;this.innerShadow.style.cssText=g}drawOuterShadow(){const t=this.getRect(),e=this.convertToGlobal({x:this.shadow.pos.x,y:this.shadow.pos.y}),i=this.shadow.angle+3*Math.PI/2,s=1===this.getDirection()?this.shadow.width:0,n=0===this.getDirection()?\"to right\":\"to left\",r=[{x:0,y:0},{x:t.pageWidth,y:0},{x:t.pageWidth,y:t.height},{x:0,y:t.height}];let o=\"polygon( \";for(const t of r)if(null!==t){let e=1===this.getDirection()?{x:-t.x+this.shadow.pos.x,y:t.y-this.shadow.pos.y}:{x:t.x-this.shadow.pos.x,y:t.y-this.shadow.pos.y};e=h.GetRotatedPoint(e,{x:s,y:100},i),o+=e.x+\"px \"+e.y+\"px, \"}o=o.slice(0,-2),o+=\")\";const a=`\\n            display: block;\\n            z-index: ${(this.getSettings().startZIndex+10).toString(10)};\\n            width: ${this.shadow.width}px;\\n            height: ${2*t.height}px;\\n            background: linear-gradient(${n}, rgba(0, 0, 0, ${this.shadow.opacity}), rgba(0, 0, 0, 0));\\n            transform-origin: ${s}px 100px;\\n            transform: translate3d(${e.x-s}px, ${e.y-100}px, 0) rotate(${i}rad);\\n            clip-path: ${o};\\n            -webkit-clip-path: ${o};\\n        `;this.outerShadow.style.cssText=a}drawLeftPage(){\"portrait\"!==this.orientation&&null!==this.leftPage&&(1===this.direction&&null!==this.flippingPage&&\"hard\"===this.flippingPage.getDrawingDensity()?(this.leftPage.getElement().style.zIndex=(this.getSettings().startZIndex+5).toString(10),this.leftPage.setHardDrawingAngle(180+this.flippingPage.getHardAngle()),this.leftPage.draw(this.flippingPage.getDrawingDensity())):this.leftPage.simpleDraw(0))}drawRightPage(){null!==this.rightPage&&(0===this.direction&&null!==this.flippingPage&&\"hard\"===this.flippingPage.getDrawingDensity()?(this.rightPage.getElement().style.zIndex=(this.getSettings().startZIndex+5).toString(10),this.rightPage.setHardDrawingAngle(180+this.flippingPage.getHardAngle()),this.rightPage.draw(this.flippingPage.getDrawingDensity())):this.rightPage.simpleDraw(1))}drawBottomPage(){if(null===this.bottomPage)return;const t=null!=this.flippingPage?this.flippingPage.getDrawingDensity():null;\"portrait\"===this.orientation&&1===this.direction||(this.bottomPage.getElement().style.zIndex=(this.getSettings().startZIndex+3).toString(10),this.bottomPage.draw(t))}drawFrame(){this.clear(),this.drawLeftPage(),this.drawRightPage(),this.drawBottomPage(),null!=this.flippingPage&&(this.flippingPage.getElement().style.zIndex=(this.getSettings().startZIndex+5).toString(10),this.flippingPage.draw()),null!=this.shadow&&null!==this.flippingPage&&(\"soft\"===this.flippingPage.getDrawingDensity()?(this.drawOuterShadow(),this.drawInnerShadow()):(this.drawHardOuterShadow(),this.drawHardInnerShadow()))}clear(){for(const t of this.app.getPageCollection().getPages())t!==this.leftPage&&t!==this.rightPage&&t!==this.flippingPage&&t!==this.bottomPage&&(t.getElement().style.cssText=\"display: none\"),t.getTemporaryCopy()!==this.flippingPage&&t.hideTemporaryCopy()}update(){super.update(),null!==this.rightPage&&this.rightPage.setOrientation(1),null!==this.leftPage&&this.leftPage.setOrientation(0)}}class x{constructor(){this._default={startPage:0,size:\"fixed\",width:0,height:0,minWidth:0,maxWidth:0,minHeight:0,maxHeight:0,drawShadow:!0,flippingTime:1e3,usePortrait:!0,startZIndex:0,autoSize:!0,maxShadowOpacity:1,showCover:!1,mobileScrollSupport:!0,swipeDistance:30,clickEventForward:!0,useMouseEvents:!0,showPageCorners:!0,disableFlipByClick:!1}}getSettings(t){const e=this._default;if(Object.assign(e,t),\"stretch\"!==e.size&&\"fixed\"!==e.size)throw new Error('Invalid size type. Available only \"fixed\" and \"stretch\" value');if(e.width<=0||e.height<=0)throw new Error(\"Invalid width or height\");if(e.flippingTime<=0)throw new Error(\"Invalid flipping time\");return\"stretch\"===e.size?(e.minWidth<=0&&(e.minWidth=100),e.maxWidth<e.minWidth&&(e.maxWidth=2e3),e.minHeight<=0&&(e.minHeight=100),e.maxHeight<e.minHeight&&(e.maxHeight=2e3)):(e.minWidth=e.width,e.maxWidth=e.width,e.minHeight=e.height,e.maxHeight=e.height),e}}!function(t,e){void 0===e&&(e={});var i=e.insertAt;if(t&&\"undefined\"!=typeof document){var s=document.head||document.getElementsByTagName(\"head\")[0],n=document.createElement(\"style\");n.type=\"text/css\",\"top\"===i&&s.firstChild?s.insertBefore(n,s.firstChild):s.appendChild(n),n.styleSheet?n.styleSheet.cssText=t:n.appendChild(document.createTextNode(t))}}(\".stf__parent {\\n  position: relative;\\n  display: block;\\n  box-sizing: border-box;\\n  transform: translateZ(0);\\n\\n  -ms-touch-action: pan-y;\\n  touch-action: pan-y;\\n}\\n\\n.sft__wrapper {\\n  position: relative;\\n  width: 100%;\\n  box-sizing: border-box;\\n}\\n\\n.stf__parent canvas {\\n  position: absolute;\\n  width: 100%;\\n  height: 100%;\\n  left: 0;\\n  top: 0;\\n}\\n\\n.stf__block {\\n  position: absolute;\\n  width: 100%;\\n  height: 100%;\\n  box-sizing: border-box;\\n  perspective: 2000px;\\n}\\n\\n.stf__item {\\n  display: none;\\n  position: absolute;\\n  transform-style: preserve-3d;\\n}\\n\\n.stf__outerShadow {\\n  position: absolute;\\n  left: 0;\\n  top: 0;\\n}\\n\\n.stf__innerShadow {\\n  position: absolute;\\n  left: 0;\\n  top: 0;\\n}\\n\\n.stf__hardShadow {\\n  position: absolute;\\n  left: 0;\\n  top: 0;\\n}\\n\\n.stf__hardInnerShadow {\\n  position: absolute;\\n  left: 0;\\n  top: 0;\\n}\");t.PageFlip=class extends class{constructor(){this.events=new Map}on(t,e){return this.events.has(t)?this.events.get(t).push(e):this.events.set(t,[e]),this}off(t){this.events.delete(t)}trigger(t,e,i=null){if(this.events.has(t))for(const s of this.events.get(t))s({data:i,object:e})}}{constructor(t,e){super(),this.isUserTouch=!1,this.isUserMove=!1,this.setting=null,this.pages=null,this.setting=(new x).getSettings(e),this.block=t}destroy(){this.ui.destroy(),this.block.remove()}update(){this.render.update(),this.pages.show()}loadFromImages(t){this.ui=new u(this.block,this,this.setting);const e=this.ui.getCanvas();this.render=new d(this,this.setting,e),this.flipController=new g(this.render,this),this.pages=new n(this,this.render,t),this.pages.load(),this.render.start(),this.pages.show(this.setting.startPage),setTimeout(()=>{this.ui.update(),this.trigger(\"init\",this,{page:this.setting.startPage,mode:this.render.getOrientation()})},1)}loadFromHTML(t){this.ui=new c(this.block,this,this.setting,t),this.render=new w(this,this.setting,this.ui.getDistElement()),this.flipController=new g(this.render,this),this.pages=new o(this,this.render,this.ui.getDistElement(),t),this.pages.load(),this.render.start(),this.pages.show(this.setting.startPage),setTimeout(()=>{this.ui.update(),this.trigger(\"init\",this,{page:this.setting.startPage,mode:this.render.getOrientation()})},1)}updateFromImages(t){const e=this.pages.getCurrentPageIndex();this.pages.destroy(),this.pages=new n(this,this.render,t),this.pages.load(),this.pages.show(e),this.trigger(\"update\",this,{page:e,mode:this.render.getOrientation()})}updateFromHtml(t){const e=this.pages.getCurrentPageIndex();this.pages.destroy(),this.pages=new o(this,this.render,this.ui.getDistElement(),t),this.pages.load(),this.ui.updateItems(t),this.render.reload(),this.pages.show(e),this.trigger(\"update\",this,{page:e,mode:this.render.getOrientation()})}clear(){this.pages.destroy(),this.ui.clear()}turnToPrevPage(){this.pages.showPrev()}turnToNextPage(){this.pages.showNext()}turnToPage(t){this.pages.show(t)}flipNext(t=\"top\"){this.flipController.flipNext(t)}flipPrev(t=\"top\"){this.flipController.flipPrev(t)}flip(t,e=\"top\"){this.flipController.flipToPage(t,e)}updateState(t){this.trigger(\"changeState\",this,t)}updatePageIndex(t){this.trigger(\"flip\",this,t)}updateOrientation(t){this.ui.setOrientationStyle(t),this.update(),this.trigger(\"changeOrientation\",this,t)}getPageCount(){return this.pages.getPageCount()}getCurrentPageIndex(){return this.pages.getCurrentPageIndex()}getPage(t){return this.pages.getPage(t)}getRender(){return this.render}getFlipController(){return this.flipController}getOrientation(){return this.render.getOrientation()}getBoundsRect(){return this.render.getRect()}getSettings(){return this.setting}getUI(){return this.ui}getState(){return this.flipController.getState()}getPageCollection(){return this.pages}startUserTouch(t){this.mousePosition=t,this.isUserTouch=!0,this.isUserMove=!1}userMove(t,e){this.isUserTouch||e||!this.setting.showPageCorners?this.isUserTouch&&h.GetDistanceBetweenTwoPoint(this.mousePosition,t)>5&&(this.isUserMove=!0,this.flipController.fold(t)):this.flipController.showCorner(t)}userStop(t,e=!1){this.isUserTouch&&(this.isUserTouch=!1,e||(this.isUserMove?this.flipController.stopMove():this.flipController.flip(t)))}},Object.defineProperty(t,\"__esModule\",{value:!0})}));\n";

const fotoPassaPrivacidade = (ev, exigir) =>
  !(ev.tipo === "foto" && ev.contem_rosto) ||
  ev.rostos_borrados === true ||
  (!exigir && ev.autorizacao_imagem === "registrada");

const CFG_PADRAO = (d, perfil = "escolar") => {
  const pf = PERFIS[perfil] ? perfil : "escolar";
  return {
    schema_versao: "portfolio.1", perfil: pf, titulo: `${pf === "escolar" ? "Portfólio docente" : "Portfólio docente: " + PERFIS[pf].rotulo.toLowerCase()} ${d.ano_letivo}`, destinatario: PERFIS[pf].destinatario,
    periodos_ids: d.periodos.map((p) => p.id), privacidade: { exigir_rostos_borrados: true },
    secoes: [...PERFIS[pf].secoes],
  };
};

function contexto(d, cfg) {
  const periodos = d.periodos.filter((p) => cfg.periodos_ids.includes(p.id));
  const periodoDe = (data) => d.periodos.find((p) => data >= p.inicio && data <= p.fim)?.id;
  const pid = (e) => e.periodo_id ?? periodoDe(e.data);
  const turmas = d.turmas.filter((t) => !cfg.turmas_ids?.length || cfg.turmas_ids.includes(t.id));
  const idsPer = new Set(periodos.map((p) => p.id));
  const entradas = d.entradas.filter((e) => idsPer.has(pid(e)) && turmas.some((t) => t.id === e.turma_id)).sort((a, b) => a.data.localeCompare(b.data));
  const avals = (d.avaliacoes ?? []).filter((a) => idsPer.has(periodoDe(a.data)) && turmas.some((t) => t.id === a.turma_id)).sort((a, b) => a.data.localeCompare(b.data));
  return { periodos, periodoDe, pid, turmas, entradas, avals, idsPer, catalogo: new Map(d.habilidades.map((h) => [h.codigo, h])) };
}

function verificar(d, cfg, vigiar = []) {
  const out = [];
  const add = (nivel, regra, onde, msg) => out.push({ nivel, regra, onde, msg });
  const c = contexto(d, cfg);
  const incluidas = new Set(c.entradas.map((e) => e.id));
  const exigir = exigirRostos(cfg);
  const perfil = perfilDe(cfg);
  const secoesSel = new Set(cfg.secoes ?? PERFIS[perfil].secoes);

  // P05 ids e referências
  for (const [nome, arr] of Object.entries({ turmas: d.turmas, periodos: d.periodos, entradas: d.entradas, avaliacoes: d.avaliacoes ?? [] })) {
    const vistos = new Set();
    for (const x of arr) { if (vistos.has(x.id)) add("bloqueante", "P05", `${nome}.${x.id}`, "id duplicado."); vistos.add(x.id); }
  }
  const turmaIds = new Set(d.turmas.map((t) => t.id)), perIds = new Set(d.periodos.map((p) => p.id)), avIds = new Set((d.avaliacoes ?? []).map((a) => a.id));
  for (const e of d.entradas) {
    if (!turmaIds.has(e.turma_id)) add("bloqueante", "P05", `entradas.${e.id}`, `turma "${e.turma_id}" não existe.`);
    if (e.periodo_id && !perIds.has(e.periodo_id)) add("bloqueante", "P05", `entradas.${e.id}`, `período "${e.periodo_id}" não existe.`);
    if (e.avaliacao_id && !avIds.has(e.avaliacao_id)) add("bloqueante", "P05", `entradas.${e.id}`, `avaliação "${e.avaliacao_id}" não existe.`);
    const per = d.periodos.find((p) => p.id === e.periodo_id);
    if (per && (e.data < per.inicio || e.data > per.fim)) add("aviso", "P08", `entradas.${e.id}`, `data ${dataBR(e.data)} fora do ${per.nome}.`);
  }

  // P03 / P02 habilidades
  const usados = new Map();
  const usa = (cod, onde) => { if (!usados.has(cod)) usados.set(cod, onde); };
  for (const e of d.entradas) for (const h of e.habilidades ?? []) usa(h, `entradas.${e.id}`);
  for (const a of d.avaliacoes ?? []) for (const i of a.itens) usa(i.habilidade, `avaliacoes.${a.id}`);
  for (const t of d.turmas) for (const p of t.habilidades_previstas ?? []) for (const h of p.codigos) usa(h, `turmas.${t.id}`);
  for (const [cod, onde] of usados) {
    const h = c.catalogo.get(cod);
    if (!h) add("bloqueante", "P03", onde, `código "${cod}" não está no catálogo de habilidades.`);
    else if (!h.verificado) add("aviso", "P02", `habilidades.${cod}`, "código ainda não conferido no documento oficial (aparece como \"a conferir\").");
  }

  // P01 rostos, P04, P06, P10 por entrada
  for (const e of d.entradas) {
    const dentro = incluidas.has(e.id);
    for (const ev of e.evidencias ?? []) {
      if (ev.tipo === "foto" && ev.contem_rosto && !fotoPassaPrivacidade(ev, exigir)) {
        add(dentro && e.destaque ? "bloqueante" : "aviso", "P01", `entradas.${e.id}.${ev.id}`, `foto com rosto sem tratamento (${exigir ? "exige rostos borrados" : "exige borrar ou autorização registrada"}).`);
      }
    }
    if (dentro && e.tipo === "aula" && !(e.habilidades?.length)) add("aviso", "P04", `entradas.${e.id}`, "aula sem habilidade: não entra na matriz de cobertura.");
    if (dentro && e.redacao_ia?.usada && !e.redacao_ia.revisada_pelo_professor) add("bloqueante", "P06", `entradas.${e.id}`, "texto redigido com IA ainda não revisado pelo professor.");
    if (dentro && e.destaque && !(e.evidencias?.length)) add("aviso", "P10", `entradas.${e.id}`, "entrada em destaque sem evidência.");
  }

  // P07 contagens
  for (const a of d.avaliacoes ?? []) {
    for (const [i, it] of a.itens.entries()) {
      const onde = `avaliacoes.${a.id}.itens[${i}]`;
      if (it.n > a.n_participantes) add("bloqueante", "P07", onde, `n (${it.n}) maior que n_participantes (${a.n_participantes}).`);
      if (it.acertos > it.n) add("bloqueante", "P07", onde, `acertos (${it.acertos}) maior que n (${it.n}).`);
      const soma = (it.erros_tipicos ?? []).reduce((t, x) => t + x.contagem, 0);
      if (soma > it.n - it.acertos) add("bloqueante", "P07", onde, `erros típicos somam ${soma}, mas só há ${it.n - it.acertos} resposta(s) incorreta(s).`);
    }
  }

  // P11 a P14 perfis (competências, reflexão, conteúdo do perfil, privacidade)
  const ids = new Map(d.entradas.map((e) => [e.id, e]));
  for (const [i, comp] of (cfg.competencias ?? []).entries()) {
    const onde = `portfolio.competencias[${i}]`;
    if (!(comp.entradas_ids ?? []).length) add("aviso", "P11", onde, `competência "${comp.nome}" sem nenhum registro do diário como evidência.`);
    for (const id of comp.entradas_ids ?? []) {
      if (!ids.has(id)) add("bloqueante", "P11", onde, `registro "${id}" não existe no diário.`);
      else if (!incluidas.has(id)) add("aviso", "P11", onde, `registro "${id}" está fora dos períodos ou das turmas escolhidos e não aparecerá no portfólio.`);
    }
  }
  if (perfil === "pos_graduacao") for (const e of c.entradas) if (e.destaque && !e.reflexao) add("aviso", "P12", `entradas.${e.id}`, "o perfil de pós-graduação pede reflexão em cada prática em destaque.");
  if (perfil !== "escolar") {
    if (!cfg.apresentacao) add("aviso", "P13", "portfolio.apresentacao", "perfil externo sem apresentação: quem avalia não conhece você pelo diário.");
    const pp = cfg.perfil_profissional ?? {};
    if (secoesSel.has("trajetoria") && !["formacao", "atuacao", "cursos", "producao"].some((k) => pp[k]?.length)) add("aviso", "P13", "portfolio.perfil_profissional", "seção de trajetória selecionada, mas sem formação, atuação, cursos ou produção.");
    if (secoesSel.has("competencias") && !(cfg.competencias ?? []).length) add("aviso", "P13", "portfolio.competencias", "seção de competências selecionada, mas nenhuma competência foi descrita.");
    if (secoesSel.has("fundamentacao") && !(cfg.fundamentacao?.questao || cfg.fundamentacao?.texto)) add("aviso", "P13", "portfolio.fundamentacao", "seção de fundamentação selecionada, mas sem questão ou texto.");
    if (cfg.privacidade?.exigir_rostos_borrados === false) add("aviso", "P14", "portfolio.privacidade", "perfil para fora da escola sempre exige rostos borrados; o valor false foi ignorado.");
  }

  // P09 nomes vigiados (varre todos os textos; não imprime o contexto)
  const termos = vigiar.map(semAcento).filter(Boolean);
  if (termos.length) {
    const andar = (o, caminho) => {
      if (typeof o === "string") { const s = semAcento(o); for (const t of termos) if (s.includes(t)) add("bloqueante", "P09", caminho, "contém um nome da lista de vigilância."); }
      else if (Array.isArray(o)) o.forEach((x, i) => andar(x, `${caminho}[${i}]`));
      else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) andar(v, caminho ? `${caminho}.${k}` : k);
    };
    andar(d, ""); andar(cfg, "portfolio");
  }
  return out;
}

function matriz(d, cfg) {
  const c = contexto(d, cfg);
  return c.turmas.map((t) => {
    const prev = new Map(c.periodos.map((p) => [p.id, new Set((t.habilidades_previstas ?? []).find((x) => x.periodo_id === p.id)?.codigos ?? [])]));
    const temPrev = [...prev.values()].some((s) => s.size);
    const eT = c.entradas.filter((e) => e.turma_id === t.id), aT = c.avals.filter((a) => a.turma_id === t.id);
    const codigos = [];
    const mais = (x) => { if (!codigos.includes(x)) codigos.push(x); };
    for (const p of c.periodos) prev.get(p.id).forEach(mais);
    for (const e of eT) (e.habilidades ?? []).forEach(mais);
    for (const a of aT) a.itens.forEach((i) => mais(i.habilidade));
    const linhas = codigos.map((cod) => ({
      codigo: cod, hab: c.catalogo.get(cod),
      celulas: c.periodos.map((p) => {
        const n = eT.filter((e) => c.pid(e) === p.id && (e.habilidades ?? []).includes(cod)).length;
        const av = aT.some((a) => c.periodoDe(a.data) === p.id && a.itens.some((i) => i.habilidade === cod));
        const prevista = prev.get(p.id).has(cod);
        const estado = n > 0 || av ? (temPrev && !prevista ? "extra" : "ok") : prevista ? "lacuna" : "vazio";
        return { n, av, estado };
      }),
    }));
    return { turma: t, periodos: c.periodos, linhas, temPrev };
  });
}

function evolucao(d, cfg, turmaId) {
  const c = contexto(d, cfg);
  const mapa = new Map();
  for (const a of c.avals.filter((x) => x.turma_id === turmaId)) {
    const porHab = new Map();
    for (const it of a.itens) { const r = porHab.get(it.habilidade) ?? { acertos: 0, n: 0 }; r.acertos += it.acertos; r.n += it.n; porHab.set(it.habilidade, r); }
    for (const [h, r] of porHab) { if (!mapa.has(h)) mapa.set(h, []); mapa.get(h).push({ data: a.data, ...r }); }
  }
  return mapa;
}

const CSS = `
@page{size:A4;margin:15mm}
*{box-sizing:border-box}
body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1b2430;font-size:11pt;line-height:1.45;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pg{page-break-after:always;padding:0}
.pg:last-child{page-break-after:auto}
h1{font-size:26pt;color:#1d3557;margin:0 0 4px}
h2{font-size:15pt;color:#1d3557;border-bottom:2px solid #2a9d8f;padding-bottom:4px;margin:0 0 10px}
h3{font-size:12pt;color:#1d3557;margin:14px 0 6px;break-after:avoid;page-break-after:avoid}
.bloco{break-inside:avoid;page-break-inside:avoid}
tr{break-inside:avoid;page-break-inside:avoid}
section.pg.capa{display:flex;flex-direction:column;justify-content:center;min-height:255mm;background:linear-gradient(150deg,#14264f,#1d3a73);color:#fff;border-left:12px solid #f7b500;padding:24px;border-radius:6px}
.capa h1{color:#fff}
.capa .sub{color:#f7b500}
.capa .meta{color:#cfdaee;overflow-wrap:anywhere;line-height:1.7}
section.pg.contracapa{display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;min-height:255mm;background:linear-gradient(150deg,#1d3a73,#14264f);color:#fff;border-right:12px solid #f7b500;padding:24px;border-radius:6px}
.contracapa .selo-capa{background:#f7b500;color:#14264f;font-weight:700;font-size:9pt;letter-spacing:.08em;text-transform:uppercase;border-radius:999px;padding:5px 14px;margin-bottom:20px}
.contracapa h2{color:#fff;border:0;font-size:20pt;margin:0 0 10px}
.contracapa .meta{color:#cfdaee;overflow-wrap:anywhere;line-height:1.7}
.contracapa .fecho{color:#f7b500;font-size:12pt;margin:22px 0 6px}
.sub{font-size:13pt;color:#4a5a6a;margin-bottom:22px}
.meta{color:#4a5a6a;font-size:10.5pt}
table{border-collapse:collapse;width:100%;font-size:9.5pt;margin:6px 0}
th,td{border:1px solid #c9d3dc;padding:4px 6px;text-align:left;vertical-align:top}
th{background:#eef3f7}
td.c{text-align:center}
.ok{background:#e3f4ea}.lacuna{background:#fde8e8;color:#8a2b2b}.extra{background:#eef0ff}.vazio{color:#9aa5b0;text-align:center}
.aconf{font-size:8pt;background:#fff3cd;border:1px solid #e6c65c;border-radius:3px;padding:0 3px;margin-left:4px;white-space:nowrap}
.card{border:1px solid #c9d3dc;border-radius:6px;padding:8px 10px;margin:8px 0;break-inside:avoid;page-break-inside:avoid}
.card .t{font-weight:700;color:#1d3557}
.ev{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
.ph{flex:1 1 150px;min-height:70px;border:1.5px dashed #9aa5b0;border-radius:4px;padding:6px;font-size:9pt;color:#4a5a6a;background:#f8fafc}
.ev img{max-width:100%;max-height:60mm;border-radius:4px}
.nota{font-size:9pt;color:#4a5a6a;margin-top:4px}
.refl{background:#f4f8fb;border-left:4px solid #2a9d8f;padding:6px 10px;margin:6px 0}
ul{margin:4px 0 4px 18px;padding:0}
.sobre{font-size:9.5pt;border:1px solid #c9d3dc;border-radius:6px;padding:8px 12px;background:#fafbfc}
`;

function montarCorpo(d, cfg) {
  const c = contexto(d, cfg);
  const exigir = exigirRostos(cfg);
  const perfil = perfilDe(cfg);
  const PF = PERFIS[perfil];
  const secoes = new Set(cfg.secoes ?? PF.secoes);
  const badge = (h) => (h && !h.verificado ? `<span class="aconf">a conferir</span>` : "");
  const codHtml = (cod) => `${esc(cod)}${badge(c.catalogo.get(cod))}`;
  const periodoTxt = c.periodos.map((p) => p.nome).join(" e ");
  const partes = [];

  partes.push(`<section class="pg capa"><h1>${esc(cfg.titulo)}</h1>${cfg.subtitulo ? `<div class="sub">${esc(cfg.subtitulo)}</div>` : ""}
    <div class="meta">${perfil === "escolar" ? "" : `<b>${esc(PF.rotulo)}</b><br>`}${esc(d.professor?.nome ?? "")}${d.professor?.escola ? ` · ${esc(d.professor.escola)}` : ""}<br>Ano letivo ${esc(d.ano_letivo)} · ${esc(periodoTxt)}<br>${c.turmas.map((t) => esc(t.nome)).join(" · ")}</div></section>`);

  const resumo = [];
  if (cfg.apresentacao) resumo.push(`<h2>Apresentação</h2><p>${esc(cfg.apresentacao)}</p><p class="nota">Os dados abaixo vêm do diário de aula. As contagens de avaliações são agregadas por item, sem identificar estudantes.</p>`);

  const lista = (rot, arr) => (arr?.length ? `<h3>${rot}</h3><ul>${arr.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "");
  if (secoes.has("fundamentacao") && (cfg.fundamentacao?.questao || cfg.fundamentacao?.texto || cfg.fundamentacao?.referencias?.length)) {
    const f = cfg.fundamentacao;
    resumo.push(`<h2>Fundamentação</h2>${f.questao ? `<div class="refl"><b>Questão que orienta a prática:</b> ${esc(f.questao)}</div>` : ""}${f.texto ? `<p>${esc(f.texto)}</p>` : ""}${lista("Referências informadas pelo autor", f.referencias)}
      <p class="nota">As referências foram escritas por você. O MathLab não cria nem confere citações: revise segundo a ABNT antes de enviar.</p>`);
  }
  if (secoes.has("trajetoria")) {
    const pp = cfg.perfil_profissional ?? {};
    const tem = ["formacao", "atuacao", "cursos", "producao"].some((k) => pp[k]?.length);
    if (tem) resumo.push(`<h2>Trajetória profissional</h2>${lista("Formação", pp.formacao)}${lista("Atuação", pp.atuacao)}${lista("Cursos e formação continuada", pp.cursos)}${lista("Produção e participações", pp.producao)}`);
  }
  if (secoes.has("competencias") && (cfg.competencias ?? []).length) {
    const porId = new Map(c.entradas.map((e) => [e.id, e]));
    const turmaNome = (id) => d.turmas.find((t) => t.id === id)?.nome ?? "";
    resumo.push(`<h2>Competências e evidências</h2>${cfg.competencias.map((comp) => {
      const es = (comp.entradas_ids ?? []).map((id) => porId.get(id)).filter(Boolean);
      return `<div class="card"><div class="t">${esc(comp.nome)}</div>${comp.descricao ? `<div>${esc(comp.descricao)}</div>` : ""}
        ${es.length ? `<ul>${es.map((e) => `<li>${dataBR(e.data)} · ${esc(turmaNome(e.turma_id))} · ${esc(e.tema)}${e.resumo ? `: ${esc(e.resumo)}` : ""}${(e.evidencias ?? []).length ? ` <span class="nota">(${e.evidencias.length} evidência(s))</span>` : ""}</li>`).join("")}</ul>` : `<div class="nota">Sem registro do diário ligado a esta competência.</div>`}</div>`;
    }).join("")}`);
  }
  if (secoes.has("matriz_cobertura")) {
    const blocos = matriz(d, cfg).map((m) => `<h3>${esc(m.turma.nome)}, ${esc(m.turma.componente)}${ETAPA[m.turma.etapa] ? ` (${esc(ETAPA[m.turma.etapa])})` : ""}</h3>
      <table><tr><th>Habilidade</th>${m.periodos.map((p) => `<th>${esc(p.nome)}</th>`).join("")}</tr>
      ${m.linhas.map((l) => `<tr><td>${codHtml(l.codigo)}${l.hab?.descricao ? `<br><span class="nota">${esc(l.hab.descricao)}</span>` : ""}</td>${l.celulas.map((x) => `<td class="c ${x.estado}">${x.estado === "lacuna" ? "lacuna" : x.estado === "vazio" ? "—" : `${x.n} reg.${x.av ? " · aval." : ""}${x.estado === "extra" ? " (não prevista)" : ""}`}</td>`).join("")}</tr>`).join("")}</table>`).join("");
    resumo.push(`<h2>Cobertura curricular</h2>${blocos}
      <p class="nota"><b>Como ler:</b> "reg." = registros no diário que trabalharam a habilidade; "aval." = houve avaliação dela no período; "lacuna" = prevista no planejamento e sem registro. Baseado nos registros: uma lacuna pode ser aula dada e não registrada.</p>`);
  }

  if (secoes.has("evolucao")) {
    const linhas = c.turmas.map((t) => [t, [...evolucao(d, cfg, t.id)].filter(([, v]) => v.length >= 2)]).filter(([, ev]) => ev.length);
    if (linhas.length) resumo.push(`<h2>Evolução por habilidade</h2>${linhas.map(([t, ev]) => `<div class="bloco"><h3>${esc(t.nome)}</h3><table><tr><th>Habilidade</th><th>Percentual de acerto nos itens, por avaliação</th></tr>${ev.map(([cod, v]) => `<tr><td>${codHtml(cod)}</td><td>${v.map((x) => `${pct(x.acertos, x.n)}% (${x.acertos}/${x.n}) em ${dataBR(x.data)}`).join(" → ")}</td></tr>`).join("")}</table></div>`).join("")}
      <p class="nota">Compara itens de provas diferentes: indica tendência, não é medida rigorosa de aprendizagem. Contagens de respostas, sem identificar estudantes.</p>`);
  }
  if (resumo.length) partes.push(`<section class="pg">${resumo.join("\n")}</section>`);

  for (const t of c.turmas) {
    const eT = c.entradas.filter((e) => e.turma_id === t.id);
    const aT = c.avals.filter((a) => a.turma_id === t.id);
    let h = `<section class="pg"><h2>${esc(t.nome)}, ${esc(t.componente)}</h2>`;
    if (secoes.has("linha_do_periodo")) {
      h += `<h3>Linha do período</h3><table><tr><th>Data</th><th>Tipo</th><th>Tema</th><th>Habilidades</th></tr>${eT.map((e) => `<tr><td>${dataBR(e.data)}</td><td>${esc(TIPO[e.tipo])}</td><td>${esc(e.tema)}</td><td>${(e.habilidades ?? []).map(codHtml).join("<br>")}</td></tr>`).join("")}</table>`;
    }
    if (secoes.has("destaques")) {
      const todos = eT.filter((e) => e.destaque), ds = todos.slice(0, PF.maxDestaques);
      if (ds.length) h += `<h3>${PF.tituloDestaques}</h3>${todos.length > ds.length ? `<p class="nota">Mostrando ${ds.length} de ${todos.length} práticas em destaque desta turma.</p>` : ""}${ds.map((e) => `<div class="card"><div class="t">${dataBR(e.data)} · ${esc(e.tema)}</div>${e.resumo ? `<div>${esc(e.resumo)}</div>` : ""}
        <div class="nota">${(e.habilidades ?? []).map(codHtml).join(" · ")}</div>
        ${(e.evidencias ?? []).length ? `<div class="ev">${e.evidencias.map((ev) => (typeof ev.dataurl === "string" && /^data:image\//i.test(ev.dataurl) && fotoPassaPrivacidade(ev, exigir)) ? `<figure style="margin:0"><img src="${esc(ev.dataurl)}" alt="${esc(ev.descricao)}"><figcaption class="nota">${esc(ev.descricao)}</figcaption></figure>` : `<div class="ph"><b>${esc(ev.tipo === "foto" ? `Foto (${ev.conteudo})` : ev.tipo)}</b><br>${esc(ev.descricao)}${ev.contem_rosto ? `<br><i>${ev.rostos_borrados ? "rostos borrados" : exigir ? "" : "autorização registrada"}</i>` : ""}</div>`).join("")}</div>` : ""}
        ${e.reflexao ? `<div class="refl"><b>Reflexão:</b> ${esc(e.reflexao)}</div>` : ""}</div>`).join("")}`;
    }
    if (secoes.has("avaliacoes") && aT.length) {
      h += `<h3>Avaliações e o que mostraram</h3>${aT.map((a) => `<div class="card"><div class="t">${dataBR(a.data)} · ${esc(a.instrumento)} · ${a.n_participantes} participantes</div>
        <table><tr><th>Item</th><th>Habilidade</th><th>Acerto</th><th>Erro mais frequente</th></tr>${a.itens.map((i) => { const top = [...(i.erros_tipicos ?? [])].sort((x, y) => y.contagem - x.contagem)[0]; return `<tr><td>${esc(i.item)}</td><td>${codHtml(i.habilidade)}</td><td class="c">${pct(i.acertos, i.n)}% (${i.acertos}/${i.n})</td><td>${top ? `${esc(top.descricao)} (${top.contagem})` : "—"}</td></tr>`; }).join("")}</table>
        ${a.intervencao ? `<div class="refl"><b>O que foi feito depois:</b> ${esc(a.intervencao)}</div>` : ""}</div>`).join("")}`;
    }
    partes.push(h + "</section>");
  }

  let refl = "";
  if (secoes.has("reflexao") && (cfg.reflexao_geral || cfg.proximos_passos?.length)) {
    refl = `<h2>Reflexão e próximos passos</h2>${cfg.reflexao_geral ? `<div class="refl">${esc(cfg.reflexao_geral)}</div>` : ""}${cfg.proximos_passos?.length ? `<h3>Próximos passos</h3><ul>${cfg.proximos_passos.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}`;
  }

  const aConf = [...new Set([...c.entradas.flatMap((e) => e.habilidades ?? []), ...c.avals.flatMap((a) => a.itens.map((i) => i.habilidade))])].filter((x) => c.catalogo.get(x) && !c.catalogo.get(x).verificado);
  partes.push(`<section class="pg">${refl}<h2>Sobre este portfólio</h2><div class="sobre"><ul>
    <li>Gerado a partir do diário de aula do próprio professor; nada foi acrescentado por terceiros.</li>
    <li>Não contém nomes de estudantes. As avaliações aparecem como contagens por item.</li>
    <li>Fotos: ${exigir ? "só entram fotos sem rosto ou com rostos borrados." : "fotos com rosto só entram se borradas ou com autorização registrada."}</li>
    <li>Habilidades ainda não conferidas no documento oficial: ${aConf.length ? aConf.map(esc).join("; ") : "nenhuma"}.</li>
    <li>A matriz de cobertura reflete o que foi registrado, não necessariamente tudo o que foi trabalhado.</li>${perfil === "processo_seletivo" ? `<li>Seleção de até ${PF.maxDestaques} práticas por turma; o diário completo permanece com o autor.</li>` : ""}${perfil === "pos_graduacao" ? `<li>A fundamentação e as referências são do autor; o MathLab não cria citações.</li>` : ""}</ul></div></section>`);

  partes.push(`<section class="pg contracapa"><span class="selo-capa">MathLab Aulas Visuais</span><h2>${esc(cfg.titulo)}</h2>
    <div class="meta">${esc(d.professor?.nome ?? "")}${d.professor?.escola ? ` · ${esc(d.professor.escola)}` : ""}<br>Ano letivo ${esc(d.ano_letivo)} · ${esc(periodoTxt)}<br>${c.turmas.map((t) => esc(t.nome)).join(" · ")}</div>
    <p class="fecho">Registro, evidência e reflexão, turma a turma.</p>
    <div class="meta">Portfólio gerado a partir do diário de aula do próprio professor.</div></section>`);

  return partes.join("\n");
}

const comEscopo = (h) => h.replace(/<th>/g, '<th scope="col">');

function montarHtml(d, cfg) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(cfg.titulo)}</title><style>${CSS}</style></head><body><main>${comEscopo(montarCorpo(d, cfg))}</main></body></html>`;
}

// ---- Flipbook (StPageFlip) ----
// Roda no navegador: lê a versão corrida (#linear), divide em páginas do tamanho da janela e liga o StPageFlip.
// Sem JavaScript, ou se a biblioteca falhar, a pessoa continua vendo a versão corrida, que é o documento completo.
function paginadorNoNavegador() {
  var raiz = document.documentElement;
  var linear = document.getElementById("linear");
  var app = document.getElementById("app");
  var livro = document.getElementById("livro");
  var ind = document.getElementById("indicador");
  var btnPrev = document.getElementById("prev"), btnNext = document.getElementById("next"), btnModo = document.getElementById("modo");
  var btnPrimeira = document.getElementById("primeira"), btnUltima = document.getElementById("ultima");
  var btnIndice = document.getElementById("btn-indice"), btnMinis = document.getElementById("btn-miniaturas"), btnIr = document.getElementById("btn-ir");
  var painelIndice = document.getElementById("indice"), painelMinis = document.getElementById("miniaturas");
  var formIr = document.getElementById("form-ir"), campoPagina = document.getElementById("campo-pagina");
  var deslize = document.getElementById("deslize"), progresso = document.getElementById("progresso-barra");
  var btnZoomMenos = document.getElementById("zoom-menos"), btnZoomMais = document.getElementById("zoom-mais"), rotuloZoom = document.getElementById("zoom-rotulo");
  var btnTela = document.getElementById("btn-tela-cheia");
  if (!window.St || !linear || !livro) return;
  var reduzir = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var flip = null, total = 0, ativo = false;
  var paginasAtuais = [], nomesSecao = [], inicioSecao = [], secaoDaPagina = [];
  var paginaAtual = 0, minisMontadas = false;
  // Zoom de leitura: níveis de fonte com repaginação. Pinça fica fora de
  // propósito: ela conflita com o gesto de folhear do StPageFlip.
  var NIVEIS_ZOOM = [0.85, 1, 1.15, 1.3, 1.5], zoomIdx = 1;

  function medidas() {
    var w = Math.max(280, Math.min(window.innerWidth - 24, 1500));
    var h = Math.max(380, window.innerHeight - (window.innerWidth <= 640 ? 235 : 190));
    var doisLados = w >= 900;
    var pw = doisLados ? Math.floor(w / 2) : w;
    var ph = Math.floor(pw * 1.414);
    if (ph > h) { ph = h; pw = Math.floor(ph / 1.414); }
    return { pw: pw, ph: ph, doisLados: doisLados };
  }
  function vars(el, m) { el.style.setProperty("--fs", (Math.max(8.5, Math.min(13, m.pw / 52)) * NIVEIS_ZOOM[zoomIdx]) + "px"); el.style.setProperty("--pad", Math.round(m.pw * 0.07) + "px"); }
  function novaPagina(m, secao) {
    var p = document.createElement("div");
    p.className = "fp";
    var i = document.createElement("div"); i.className = "fpi"; vars(i, m); p.appendChild(i);
    if (secao !== undefined) p.setAttribute("data-secao", secao);
    return p;
  }
  function cabe(p) { return p.scrollHeight <= p.clientHeight + 1; }
  function nomeDaSecao(sec, si) {
    if (sec.classList.contains("capa")) return "Capa";
    if (sec.classList.contains("contracapa")) return "Contracapa";
    var t = sec.querySelector("h2, h1");
    var nome = t ? t.textContent.replace(/\s+/g, " ").trim() : "";
    return nome || ("Seção " + (si + 1));
  }
  function paginar(m) {
    var medidor = document.createElement("div");
    medidor.className = "fpi medidor"; vars(medidor, m);
    medidor.style.width = m.pw + "px"; medidor.style.height = m.ph + "px";
    document.body.appendChild(medidor);
    var paginas = [];
    nomesSecao = []; inicioSecao = []; secaoDaPagina = [];
    var atual = null, conteudo = [], secaoCorrente = 0;
    function fecha() {
      if (conteudo.length) {
        conteudo.forEach(function (n) { atual.firstChild.appendChild(n); });
        secaoDaPagina[paginas.length] = secaoCorrente;
        paginas.push(atual);
      }
      atual = novaPagina(m, secaoCorrente); conteudo = []; medidor.innerHTML = "";
    }
    var secoes = linear.querySelectorAll(":scope > section.pg");
    secoes.forEach(function (sec, si) {
      nomesSecao[si] = nomeDaSecao(sec, si);
      // Cada seção (resumo, turma, reflexão) começa em página nova: capítulo
      // de livro, índice limpo e endereço estável por seção ao redimensionar.
      if (conteudo.length) fecha();
      secaoCorrente = si;
      atual = novaPagina(m, si); medidor.innerHTML = ""; conteudo = [];
      inicioSecao[si] = paginas.length;
      if (sec.classList.contains("capa") || sec.classList.contains("contracapa")) {
        atual.classList.add(sec.classList.contains("capa") ? "capa-fp" : "contracapa-fp");
        conteudo.push(sec.cloneNode(true));
        fecha();
        return;
      }
      function tenta(n) { medidor.appendChild(n); var ok = cabe(medidor); if (!ok) medidor.removeChild(n); return ok; }
      Array.prototype.slice.call(sec.children).forEach(function (filho) {
        var n = filho.cloneNode(true);
        if (tenta(n)) { conteudo.push(n); return; }
        // não coube: leva junto o título que ficou sozinho no fim da página
        var sozinhos = [];
        while (conteudo.length > 1 && /^H[23]$/.test(conteudo[conteudo.length - 1].tagName)) sozinhos.unshift(conteudo.pop());
        fecha();
        sozinhos.forEach(function (h) { medidor.appendChild(h); conteudo.push(h); });
        if (tenta(n)) { conteudo.push(n); return; }
        if (n.tagName === "TABLE") {
          var cab = n.rows[0], linhas = Array.prototype.slice.call(n.rows, 1);
          var t = null;
          linhas.forEach(function (l) {
            if (!t) { t = n.cloneNode(false); t.appendChild(cab.cloneNode(true)); medidor.appendChild(t); conteudo.push(t); }
            t.appendChild(l.cloneNode(true));
            if (!cabe(medidor) && t.rows.length > 2) { t.removeChild(t.lastChild); fecha(); t = null; t = n.cloneNode(false); t.appendChild(cab.cloneNode(true)); medidor.appendChild(t); conteudo.push(t); t.appendChild(l.cloneNode(true)); }
          });
        } else { n.classList.add("longo"); medidor.appendChild(n); conteudo.push(n); }
      });
      fecha();
    });
    document.body.removeChild(medidor);
    paginas.forEach(function (p, i) {
      p.classList.add(i % 2 ? "fp-impar" : "fp-par");
      if (p.querySelector(".longo")) {
        p.classList.add("tem-rola");
        var aviso = document.createElement("div");
        aviso.className = "rola-aviso"; aviso.setAttribute("aria-hidden", "true");
        aviso.textContent = "Há mais conteúdo: role dentro do bloco";
        p.appendChild(aviso);
      }
      p.setAttribute("role", "group"); p.setAttribute("aria-roledescription", "página");
      p.setAttribute("aria-label", "Página " + (i + 1) + " de " + paginas.length + ": " + (nomesSecao[secaoDaPagina[i]] || ""));
      var rod = document.createElement("div"); rod.className = "pn"; rod.setAttribute("aria-hidden", "true"); rod.textContent = (i + 1) + " / " + paginas.length; p.appendChild(rod);
    });
    return paginas;
  }
  function clampPagina(n) {
    n = parseInt(n, 10);
    if (isNaN(n)) return null;
    return Math.max(1, Math.min(total || 1, n));
  }
  function paginaDoHash() {
    // Sem clamp aqui: o total só existe depois de paginar, e o clamp
    // acontece em monta(), já com o total conhecido.
    var m = /#pagina=(\d+)/.exec(window.location.hash || "");
    return m ? parseInt(m[1], 10) : null;
  }
  function texto(i) {
    var nome = nomesSecao[secaoDaPagina[i]] || "";
    var duas = flip && flip.getOrientation && flip.getOrientation() === "landscape" && i > 0 && i + 1 < total;
    var pag = duas ? "Páginas " + (i + 1) + " e " + (i + 2) + " de " + total : "Página " + (i + 1) + " de " + total;
    return nome ? nome + " · " + pag : pag;
  }
  function atualizar(i) {
    paginaAtual = i;
    ind.textContent = texto(i);
    if (deslize) { deslize.max = total; deslize.value = i + 1; deslize.setAttribute("aria-valuetext", texto(i)); }
    if (progresso) progresso.style.width = (total ? ((i + 1) / total) * 100 : 0) + "%";
    if (btnPrimeira) btnPrimeira.disabled = i <= 0;
    if (btnPrev) btnPrev.disabled = i <= 0;
    if (btnNext) btnNext.disabled = i >= total - 1;
    if (btnUltima) btnUltima.disabled = i >= total - 1;
    if (rotuloZoom) rotuloZoom.textContent = Math.round(NIVEIS_ZOOM[zoomIdx] * 100) + "%";
    if (btnZoomMenos) btnZoomMenos.disabled = zoomIdx <= 0;
    if (btnZoomMais) btnZoomMais.disabled = zoomIdx >= NIVEIS_ZOOM.length - 1;
    // replaceState: o endereço acompanha a página sem empilhar uma entrada
    // de histórico por virada. Voltar no navegador sai do livro, como antes.
    try { window.history.replaceState(null, "", "#pagina=" + (i + 1)); } catch (e) { /* arquivo local sem histórico */ }
    Array.prototype.forEach.call(painelMinis ? painelMinis.querySelectorAll(".mini") : [], function (b, bi) {
      b.classList.toggle("atual", bi === i);
      if (bi === i) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
  }
  function irPara(n) {
    var alvo = clampPagina(n);
    if (alvo === null || !flip) return false;
    flip.flip(alvo - 1);
    return true;
  }
  function montarIndice() {
    if (!painelIndice) return;
    painelIndice.innerHTML = "";
    var titulo = document.createElement("h2"); titulo.textContent = "Índice"; painelIndice.appendChild(titulo);
    var lista = document.createElement("ol"); lista.className = "indice-lista";
    nomesSecao.forEach(function (nome, si) {
      var pagina = (inicioSecao[si] ?? 0) + 1;
      var li = document.createElement("li");
      var b = document.createElement("button"); b.type = "button"; b.className = "indice-item";
      var rot = document.createElement("span"); rot.textContent = nome;
      var num = document.createElement("span"); num.className = "indice-pagina"; num.textContent = pagina;
      b.appendChild(rot); b.appendChild(num);
      b.setAttribute("aria-label", nome + ", página " + pagina);
      b.addEventListener("click", function () { fecharPaineis(); irPara(pagina); });
      li.appendChild(b); lista.appendChild(li);
    });
    painelIndice.appendChild(lista);
  }
  function montarMiniaturas(m) {
    if (!painelMinis) return;
    painelMinis.innerHTML = "";
    var titulo = document.createElement("h2"); titulo.textContent = "Miniaturas"; painelMinis.appendChild(titulo);
    var faixa = document.createElement("div"); faixa.className = "mini-faixa";
    var largura = 84, escala = largura / m.pw;
    paginasAtuais.forEach(function (p, i) {
      var b = document.createElement("button"); b.type = "button"; b.className = "mini";
      b.setAttribute("aria-label", "Ir para a página " + (i + 1) + ": " + (nomesSecao[secaoDaPagina[i]] || ""));
      var moldura = document.createElement("span"); moldura.className = "mini-moldura";
      moldura.style.width = largura + "px"; moldura.style.height = Math.round(m.ph * escala) + "px";
      var copia = p.firstChild.cloneNode(true);
      copia.removeAttribute("id");
      copia.classList.add("mini-conteudo");
      copia.style.width = m.pw + "px"; copia.style.height = m.ph + "px";
      copia.style.transform = "scale(" + escala + ")";
      copia.setAttribute("aria-hidden", "true");
      moldura.appendChild(copia);
      var num = document.createElement("span"); num.className = "mini-num"; num.textContent = i + 1;
      b.appendChild(moldura); b.appendChild(num);
      b.addEventListener("click", function () { fecharPaineis(); irPara(i + 1); });
      faixa.appendChild(b);
    });
    painelMinis.appendChild(faixa);
    minisMontadas = true;
  }
  function fecharPaineis() {
    [painelIndice, painelMinis, formIr].forEach(function (p) { if (p) p.hidden = true; });
    [btnIndice, btnMinis, btnIr].forEach(function (b) { if (b) b.setAttribute("aria-expanded", "false"); });
  }
  function alternarPainel(painel, botao, aoAbrir) {
    var abrir = painel.hidden;
    fecharPaineis();
    if (abrir) {
      if (aoAbrir) aoAbrir();
      painel.hidden = false;
      if (botao) botao.setAttribute("aria-expanded", "true");
      var foco = painel.querySelector("button, input");
      if (foco) foco.focus();
    }
  }
  function ancoraAtual() {
    var si = secaoDaPagina[paginaAtual] ?? 0;
    return { secao: si, deslocamento: paginaAtual - (inicioSecao[si] ?? 0) };
  }
  function monta(paginaInicial) {
    if (flip) { try { flip.destroy(); } catch (e) { /* ignora */ } flip = null; }
    // O destroy do StPageFlip remove o #livro do documento. Sem recriar o
    // elemento, a repaginação (zoom, girar a tela) montaria o livro num nó
    // solto e a tela ficaria vazia, com o indicador ainda funcionando.
    if (!livro || !livro.isConnected) {
      var novo = document.createElement("div");
      novo.id = "livro";
      var ajuda = app.querySelector("p.barra");
      if (ajuda) app.insertBefore(novo, ajuda); else app.appendChild(novo);
      livro = novo;
    }
    var m = medidas();
    livro.innerHTML = "";
    paginasAtuais = paginar(m); total = paginasAtuais.length;
    paginasAtuais.forEach(function (p) { livro.appendChild(p); });
    var inicio = 1;
    if (paginaInicial && typeof paginaInicial === "object") {
      // Âncora por seção: mesma seção e mesmo deslocamento nela, mesmo que
      // a repaginação tenha mudado o número absoluto da página.
      var iniSecao = inicioSecao[paginaInicial.secao] ?? 0;
      var fimSecao = (inicioSecao[paginaInicial.secao + 1] ?? total) - 1;
      inicio = Math.max(iniSecao, Math.min(fimSecao, iniSecao + paginaInicial.deslocamento)) + 1;
    } else {
      inicio = clampPagina(paginaInicial) || 1;
    }
    flip = new window.St.PageFlip(livro, {
      width: m.pw, height: m.ph, size: "fixed", showCover: true, usePortrait: !m.doisLados, drawShadow: !reduzir, maxShadowOpacity: 0.35,
      flippingTime: reduzir ? 1 : 700, mobileScrollSupport: false, startPage: inicio - 1
    });
    flip.loadFromHTML(livro.querySelectorAll(".fp"));
    flip.on("flip", function (e) { atualizar(e.data); });
    montarIndice();
    minisMontadas = false;
    if (painelMinis && !painelMinis.hidden) montarMiniaturas(m);
    atualizar(flip.getCurrentPageIndex());
  }
  function mudarZoom(delta) {
    var novo = Math.max(0, Math.min(NIVEIS_ZOOM.length - 1, zoomIdx + delta));
    if (novo === zoomIdx || !ativo) return false;
    zoomIdx = novo;
    monta(ancoraAtual());
    var r = livro.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.5) livro.scrollIntoView({ block: "start" });
    return true;
  }
  function alternarTelaCheia() {
    try {
      if (document.fullscreenElement) { var s = document.exitFullscreen(); if (s && s.catch) s.catch(function () {}); }
      else if (app.requestFullscreen) { var r = app.requestFullscreen(); if (r && r.catch) r.catch(function () {}); }
    } catch (e) { /* navegador sem tela cheia: o livro continua utilizável */ }
  }
  function refletirTelaCheia() {
    if (!btnTela) return;
    var cheia = !!document.fullscreenElement;
    btnTela.setAttribute("aria-pressed", cheia ? "true" : "false");
    btnTela.textContent = cheia ? "Sair da tela cheia" : "Tela cheia";
  }
  function liga() {
    raiz.classList.add("flip-on"); app.hidden = false; ativo = true; btnModo.textContent = "Ler em página corrida";
    monta(paginaDoHash() || paginaAtual + 1);
  }
  function desliga() {
    fecharPaineis();
    raiz.classList.remove("flip-on"); app.hidden = true; ativo = false; btnModo.textContent = "Folhear como livro";
    if (flip) { try { flip.destroy(); } catch (e) { /* ignora */ } flip = null; }
    linear.setAttribute("tabindex", "-1"); linear.focus();
  }
  btnModo.addEventListener("click", function () { ativo ? desliga() : liga(); });
  if (btnPrev) btnPrev.addEventListener("click", function () { if (flip) flip.flipPrev(); });
  if (btnNext) btnNext.addEventListener("click", function () { if (flip) flip.flipNext(); });
  if (btnPrimeira) btnPrimeira.addEventListener("click", function () { irPara(1); });
  if (btnUltima) btnUltima.addEventListener("click", function () { irPara(total); });
  if (btnIndice) btnIndice.addEventListener("click", function () { alternarPainel(painelIndice, btnIndice); });
  if (btnMinis) btnMinis.addEventListener("click", function () {
    alternarPainel(painelMinis, btnMinis, function () { if (!minisMontadas) montarMiniaturas(medidas()); atualizar(paginaAtual); });
  });
  if (btnZoomMenos) btnZoomMenos.addEventListener("click", function () { mudarZoom(-1); });
  if (btnZoomMais) btnZoomMais.addEventListener("click", function () { mudarZoom(1); });
  if (btnTela) btnTela.addEventListener("click", alternarTelaCheia);
  document.addEventListener("fullscreenchange", refletirTelaCheia);
  if (btnIr) btnIr.addEventListener("click", function () {
    alternarPainel(formIr, btnIr, function () { if (campoPagina) campoPagina.value = paginaAtual + 1; });
  });
  if (formIr) formIr.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (irPara(campoPagina.value)) fecharPaineis();
    else campoPagina.focus();
  });
  if (deslize) {
    deslize.addEventListener("input", function () { ind.textContent = texto(clampPagina(deslize.value) - 1); });
    deslize.addEventListener("change", function () { irPara(deslize.value); });
  }
  document.addEventListener("keydown", function (ev) {
    if (!ativo || !flip) return;
    if (ev.key === "Escape") { fecharPaineis(); return; }
    var t = ev.target && ev.target.tagName;
    if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT") return;
    if (ev.key === "ArrowRight" || ev.key === "PageDown") { flip.flipNext(); ev.preventDefault(); }
    else if (ev.key === "ArrowLeft" || ev.key === "PageUp") { flip.flipPrev(); ev.preventDefault(); }
    else if (ev.key === "Home") { irPara(1); ev.preventDefault(); }
    else if (ev.key === "End") { irPara(total); ev.preventDefault(); }
    else if (ev.key === "+" || ev.key === "=") { mudarZoom(1); ev.preventDefault(); }
    else if (ev.key === "-") { mudarZoom(-1); ev.preventDefault(); }
  });
  var tempo = null;
  window.addEventListener("resize", function () {
    if (!ativo) return;
    var ancora = ancoraAtual();
    clearTimeout(tempo);
    tempo = setTimeout(function () { monta(ancora); }, 250);
  });
  app.hidden = true;
  btnModo.hidden = false;
  btnModo.textContent = "Folhear como livro";
  window.__flipbook = {
    liga: liga, desliga: desliga,
    total: function () { return total; },
    flip: function () { return flip; },
    irPara: irPara,
    pagina: function () { return paginaAtual + 1; },
    secoes: function () { return nomesSecao.map(function (nome, si) { return { nome: nome, pagina: (inicioSecao[si] ?? 0) + 1 }; }); },
    zoom: function () { return NIVEIS_ZOOM[zoomIdx]; },
    mudarZoom: mudarZoom,
  };
  liga();
}

const CSS_FLIP = `
html.flip-on #linear{display:none}
#app{background:#14264f;min-height:100vh;padding:8px 12px 16px;color:#fff;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-x:hidden;position:relative}
#app[hidden]{display:none}
.barra{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;margin:6px 0 10px}
.barra button,#modo{font:inherit;font-size:14px;background:#f7b500;color:#14264f;border:0;border-radius:8px;padding:9px 12px;cursor:pointer;min-height:40px}
.barra button:disabled{opacity:.45;cursor:default}
.barra button:focus-visible,#modo:focus-visible,.indice-item:focus-visible,.mini:focus-visible{outline:3px solid #fff;outline-offset:2px}
.barra button:hover:not(:disabled),#modo:hover{background:#ffd34d}
#indicador{min-width:12em;max-width:100%;text-align:center;font-size:14px;flex:1 1 12em}
#progresso{height:5px;background:#ffffff33;border-radius:99px;overflow:hidden;max-width:900px;margin:0 auto 10px}
#progresso-barra{height:100%;width:0;background:#f7b500;transition:width .3s}
#deslize{flex:1 1 220px;max-width:520px;accent-color:#f7b500;min-height:32px}
#form-ir{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;margin:0 auto 10px}
#form-ir[hidden]{display:none}
#form-ir label{font-size:14px}
#campo-pagina{font:inherit;font-size:15px;width:6em;padding:8px;border-radius:8px;border:2px solid #f7b500}
#form-ir button{font:inherit;font-size:14px;background:#f7b500;color:#14264f;border:0;border-radius:8px;padding:9px 14px;cursor:pointer;min-height:40px}
.painel{position:absolute;left:12px;right:12px;top:118px;z-index:30;max-width:430px;margin:0 auto;background:#fff;color:#1b2430;border-radius:14px;box-shadow:0 14px 44px #0009;padding:14px;max-height:72vh;overflow:auto}
.painel[hidden]{display:none}
.painel h2{margin:0 0 10px;font-size:17px;color:#14264f;border:0}
.indice-lista{list-style:none;margin:0;padding:0}
.indice-item{display:flex;justify-content:space-between;gap:14px;width:100%;text-align:left;font:inherit;font-size:15px;line-height:1.35;background:#eef3fb;color:#14264f;border:1px solid #d9e0ea;border-radius:10px;padding:11px 12px;margin:0 0 8px;cursor:pointer;min-height:44px}
.indice-item:hover{background:#dfe9f8}
.indice-pagina{font-weight:700;background:#f7b500;border-radius:99px;padding:1px 9px;height:fit-content}
#miniaturas{max-width:760px}
.mini-faixa{display:flex;gap:10px;overflow-x:auto;padding:4px 2px 10px}
.mini{flex:0 0 auto;background:#eef3fb;border:2px solid #d9e0ea;border-radius:10px;padding:6px;cursor:pointer;font:inherit}
.mini.atual{border-color:#f7b500;background:#fff6dd}
.mini-moldura{display:block;position:relative;overflow:hidden;background:#fff;border:1px solid #c9d3dc}
.mini-conteudo{position:absolute;left:0;top:0;transform-origin:top left;pointer-events:none}
.mini-num{display:block;text-align:center;font-size:12px;font-weight:700;color:#14264f;margin-top:4px}
#zoom-rotulo{min-width:3.4em;text-align:center;font-size:14px;font-weight:700}
#livro{margin:0 auto;max-width:100%;filter:drop-shadow(0 18px 34px #00000073)}
.fp-par{box-shadow:inset -22px 0 26px -22px #14264f59}
.fp-impar{box-shadow:inset 22px 0 26px -22px #14264f59}
.fp.tem-rola::after{content:"";position:absolute;left:0;right:0;bottom:0;height:52px;background:linear-gradient(transparent,#14264f2e);pointer-events:none}
.rola-aviso{position:absolute;left:50%;transform:translateX(-50%);bottom:24px;z-index:5;background:#14264f;color:#fff;font-size:11px;font-weight:700;border-radius:999px;padding:4px 12px;white-space:nowrap;pointer-events:none}
@media (max-width:640px){
  #app{padding:8px 8px 168px}
  #app .barra[role="toolbar"]{position:fixed;left:0;right:0;bottom:0;z-index:60;background:#14264fe8;backdrop-filter:blur(6px);margin:0;padding:10px 8px calc(10px + env(safe-area-inset-bottom));flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;box-shadow:0 -8px 24px #0006}
  #app .barra[role="toolbar"] button{min-height:48px;min-width:48px;flex:0 0 auto}
  #indicador{flex:0 0 auto;min-width:10em}
  .painel{top:64px;max-height:calc(100vh - 190px)}
}
.fp{background:#fff;color:#1b2430;overflow:hidden;position:relative}
.fpi,.medidor{box-sizing:border-box;width:100%;height:100%;overflow:hidden;line-height:1.4;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:var(--fs,11px);padding:var(--pad,24px);padding-bottom:calc(var(--pad,24px) + 1.8em)}
.medidor{position:absolute;left:-99999px;top:0;visibility:hidden}
.fp .pg,.medidor .pg{padding:0;page-break-after:auto}
.fpi *,.medidor *{max-width:100%}
.fpi h1,.medidor h1{font-size:1.9em;overflow-wrap:break-word}
.fpi h2,.medidor h2{font-size:1.35em;overflow-wrap:break-word}
.fpi h3,.medidor h3{font-size:1.1em}
.fpi table,.medidor table{font-size:.85em}
.fpi p,.medidor p{font-size:1em;margin:.4em 0}.fpi .nota,.medidor .nota,.fpi .meta,.medidor .meta,.fpi .sobre,.medidor .sobre{font-size:.82em}.fpi .sub,.medidor .sub{font-size:1.2em}.fpi .aconf,.medidor .aconf{font-size:.72em}.fpi .ph,.medidor .ph{font-size:.82em}
.fpi section.pg.capa,.medidor section.pg.capa,.fpi section.pg.contracapa,.medidor section.pg.contracapa{min-height:0;height:100%;box-sizing:border-box}
.fpi .capa,.medidor .capa{border-left-width:8px}
.fpi .contracapa,.medidor .contracapa{border-right-width:8px}
.fpi .longo,.medidor .longo{overflow:auto;max-height:100%;box-shadow:inset 0 -18px 14px -14px #14264f66}
.fp .pn{position:absolute;left:0;right:0;bottom:6px;text-align:center;font-size:11px;color:#6b7785}
.pulo{position:absolute;left:-9999px}.pulo:focus{left:8px;top:8px;background:#fff;color:#14264f;padding:8px;z-index:10}
@media print{#app,.pulo{display:none!important}html.flip-on #linear{display:block!important}}
@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}#progresso-barra{transition:none}}
`;

/**
 * Flipbook em HTML único. `opts.lib` é o texto da biblioteca StPageFlip (assets/vendor/page-flip/page-flip.browser.js).
 * O corpo é o mesmo do portfólio corrido, que fica na página como alternativa completa.
 */
function montarFlipbook(d, cfg, opts = {}) {
  if (!opts.lib) throw new Error("montarFlipbook precisa do texto da biblioteca StPageFlip em opts.lib.");
  const lib = String(opts.lib).replace(/<\/script/gi, "<\\/script");
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(cfg.titulo)} (para folhear)</title><style>${CSS}${CSS_FLIP}</style></head><body>
<a class="pulo" href="#linear">Ir para a versão em página corrida</a>
<div id="app" hidden>
<div class="barra" role="toolbar" aria-label="Controles do livro">
<button id="btn-indice" type="button" aria-expanded="false" aria-controls="indice">Índice</button>
<button id="btn-miniaturas" type="button" aria-expanded="false" aria-controls="miniaturas">Miniaturas</button>
<button id="primeira" type="button" aria-label="Primeira página">|◀</button>
<button id="prev" type="button" aria-label="Página anterior">◀ Anterior</button>
<span id="indicador" role="status" aria-live="polite"></span>
<button id="next" type="button" aria-label="Próxima página">Próxima ▶</button>
<button id="ultima" type="button" aria-label="Última página">▶|</button>
<button id="btn-ir" type="button" aria-expanded="false" aria-controls="form-ir">Ir para página</button>
<button id="zoom-menos" type="button" aria-label="Diminuir a fonte do livro">A-</button>
<span id="zoom-rotulo" role="status" aria-label="Nível de zoom da fonte">100%</span>
<button id="zoom-mais" type="button" aria-label="Aumentar a fonte do livro">A+</button>
<button id="btn-tela-cheia" type="button" aria-pressed="false">Tela cheia</button>
</div>
<form id="form-ir" hidden novalidate><label for="campo-pagina">Página</label><input id="campo-pagina" type="number" min="1" step="1" inputmode="numeric"><button type="submit">Ir</button></form>
<div class="barra"><input id="deslize" type="range" min="1" max="1" step="1" value="1" aria-label="Deslizar para a página"></div>
<div id="progresso" aria-hidden="true"><div id="progresso-barra"></div></div>
<nav id="indice" class="painel" aria-label="Índice do portfólio" hidden></nav>
<div id="miniaturas" class="painel" aria-label="Miniaturas das páginas" hidden></div>
<div id="livro" aria-label="${esc(cfg.titulo)}"></div>
<p class="barra" style="font-size:13px">Setas do teclado, Home e End viram as páginas. Teclas + e - ajustam a fonte. Esc fecha o índice e as miniaturas e sai da tela cheia.</p>
</div>
<div class="barra" style="margin:8px"><button id="modo" type="button" hidden>Folhear como livro</button></div>
<main id="linear">${comEscopo(montarCorpo(d, cfg))}</main>
<script>${lib}</script>
<script>(${paginadorNoNavegador.toString()})();</script></body></html>`;
}

// ---- Mural por turma ----
// A mesma fonte do livro, outra vista: cartões em colunas por bimestre,
// para olhar o ano da turma de relance. HTML único, offline, sem rede,
// sem comentários e sem reações. A ordem é editorial: turma, bimestre, data.
const CSS_MURAL = `
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#eef1f6;color:#1b2430}
header{background:linear-gradient(135deg,#14264f,#1d3a73);color:#fff;padding:28px 20px 22px}
.wrap{max-width:1180px;margin:0 auto;padding:0 16px}
header .wrap{padding:0}
.selo{display:inline-block;background:#f7b500;color:#14264f;font-weight:700;font-size:12px;letter-spacing:.08em;text-transform:uppercase;border-radius:999px;padding:5px 12px}
h1{margin:14px 0 6px;font-size:clamp(25px,4.5vw,38px);line-height:1.12;overflow-wrap:break-word}
.sub{margin:0;color:#cfdaee;max-width:680px;line-height:1.5}
nav.turmas{display:flex;gap:8px;flex-wrap:wrap;margin-top:18px}
nav.turmas a{border:1px solid #ffffff66;color:#fff;text-decoration:none;border-radius:999px;padding:8px 14px;font-size:14px;min-height:40px;display:inline-flex;align-items:center}
nav.turmas a:focus-visible{outline:3px solid #f7b500;outline-offset:2px}
main{padding:22px 0 36px}
section.turma{margin:0 0 34px}
.turma-cab{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}
.turma-cab h2{margin:0;font-size:26px;color:#14264f}
.turma-cab p{margin:0;color:#5b6a7a}
.colunas{display:grid;grid-template-columns:repeat(auto-fit,minmax(248px,1fr));gap:16px;margin-top:16px;align-items:start}
.coluna{background:#e3e9f2;border:1px solid #d9e0ea;border-radius:16px;padding:12px}
.coluna h3{margin:2px 4px 12px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#14264f}
.coluna .vazia{margin:4px;color:#5b6a7a;font-size:14px;line-height:1.5}
.cartao{background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 2px 10px #14264f14;margin-bottom:12px}
.cartao .foto{display:flex;align-items:flex-end;min-height:118px;padding:10px;color:#fff;font-weight:700;font-size:13px;line-height:1.4;text-shadow:0 1px 4px #0009}
.cartao .foto img{display:block;width:100%;height:170px;object-fit:cover}
.cartao figure{margin:0}
.cartao figcaption{font-size:12px;color:#5b6a7a;padding:7px 12px 0;line-height:1.45}
.f-caderno{background:linear-gradient(135deg,#2e7d6b,#57b894)}
.f-mural{background:linear-gradient(135deg,#b3541e,#e08a3c)}
.f-quadro{background:linear-gradient(135deg,#1d6fa5,#4aa3d8)}
.f-pessoas{background:linear-gradient(135deg,#5b4a9e,#8f7fd6)}
.f-outro{background:linear-gradient(135deg,#3f6b2e,#77a84f)}
.cartao .corpo{padding:12px 14px 14px}
.cartao h4{margin:0 0 6px;font-size:16px;line-height:1.3;overflow-wrap:break-word}
.cartao p{margin:0;font-size:14px;line-height:1.55;color:#33414f}
.meta{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.chip{font-size:11px;font-weight:700;border-radius:999px;padding:3px 9px;background:#eef3fb;color:#1d3a73;border:1px solid #d9e0ea}
.chip.destaque{background:#f7b500;color:#14264f;border-color:#f7b500}
.chip .aconf{font-size:10px;background:#fff3cd;border:1px solid #e6c65c;border-radius:3px;padding:0 3px;margin-left:4px}
.linha-tempo{margin-top:22px;background:#fff;border:1px solid #d9e0ea;border-radius:16px;padding:16px 18px}
.linha-tempo h3{margin:0 0 4px;font-size:17px;color:#14264f}
.linha-tempo .nota-lt{margin:0 0 12px;color:#5b6a7a;font-size:13px}
.linha-tempo ol{list-style:none;margin:0;padding:0 0 0 18px;border-left:3px solid #d9e0ea}
.linha-tempo li{position:relative;padding:0 0 14px 14px}
.linha-tempo li::before{content:"";position:absolute;left:-26px;top:4px;width:11px;height:11px;border-radius:50%;background:#f7b500;border:2px solid #14264f}
.linha-tempo .quando{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#1d3a73}
.linha-tempo .o-que{font-size:15px;font-weight:700;color:#1b2430;line-height:1.35}
.linha-tempo .detalhe{font-size:13.5px;color:#33414f;line-height:1.5}
footer{color:#5b6a7a;font-size:13px;text-align:center;padding:0 16px 30px;line-height:1.6}
@media print{header{background:#14264f}nav.turmas{display:none}.cartao,.linha-tempo li{break-inside:avoid;box-shadow:none}.cartao{border:1px solid #d9e0ea}}
`;

/**
 * Mural por turma em HTML único. Cartões vêm das entradas do diário nos
 * períodos e turmas escolhidos na configuração. Foto só entra embutida se
 * for dataurl de imagem E passar na regra de privacidade do P01: o mural
 * mostra também entradas sem destaque, em que o P01 é só aviso, então foto
 * com rosto sem tratamento vira marcador com a descrição, sem o dataurl
 * em lugar nenhum do arquivo. Nenhum recurso externo é carregado.
 */
function montarMural(d, cfg) {
  const c = contexto(d, cfg);
  const exigir = exigirRostos(cfg);
  const badge = (h) => (h && !h.verificado ? `<span class="aconf">a conferir</span>` : "");
  const chipHab = (cod) => `<span class="chip">${esc(cod)}${badge(c.catalogo.get(cod))}</span>`;
  const fotoHtml = (e) => {
    const ev = (e.evidencias ?? [])[0];
    if (!ev) return "";
    if (typeof ev.dataurl === "string" && /^data:image\//i.test(ev.dataurl) && fotoPassaPrivacidade(ev, exigir)) {
      return `<figure><img src="${esc(ev.dataurl)}" alt="${esc(ev.descricao)}"><figcaption>${esc(ev.descricao)}</figcaption></figure>`;
    }
    const classe = ["caderno", "mural", "quadro", "pessoas"].includes(ev.conteudo) ? ev.conteudo : "outro";
    const rotulo = ev.tipo === "foto" ? `Foto: ${ev.descricao}` : `${ev.tipo}: ${ev.descricao}`;
    return `<div class="foto f-${classe}" role="img" aria-label="${esc(rotulo)}">${esc(rotulo)}</div>`;
  };
  const cartao = (e) => `<article class="cartao">${fotoHtml(e)}<div class="corpo">
    <h4>${esc(e.tema)}</h4>${e.resumo ? `<p>${esc(e.resumo)}</p>` : ""}
    <div class="meta">${e.destaque ? `<span class="chip destaque">Destaque</span>` : ""}${(e.habilidades ?? []).map(chipHab).join("")}<span class="chip">${dataBR(e.data)}</span><span class="chip">${esc(TIPO[e.tipo] ?? e.tipo)}</span></div>
    </div></article>`;
  const secoesTurma = c.turmas.map((t) => {
    const eT = c.entradas.filter((e) => e.turma_id === t.id);
    const colunas = c.periodos.map((p) => {
      const es = eT.filter((e) => c.pid(e) === p.id);
      return `<section class="coluna" aria-label="${esc(t.nome)}, ${esc(p.nome)}"><h3>${esc(p.nome)} · ${es.length} registro(s)</h3>${es.length ? es.map(cartao).join("\n") : `<p class="vazia">Sem registros neste período.</p>`}</section>`;
    }).join("\n");
    const nomePeriodo = (e) => c.periodos.find((p) => p.id === c.pid(e))?.nome ?? "";
    const linhaTempo = `<section class="linha-tempo" id="linha-${esc(t.id)}" aria-label="Linha do tempo de ${esc(t.nome)}">
      <h3>Linha do tempo: ${esc(t.nome)}</h3>
      <p class="nota-lt">Todos os registros da turma em ordem cronológica, do mesmo diário dos cartões acima.</p>
      ${eT.length ? `<ol>${eT.map((e) => `<li><div class="quando">${dataBR(e.data)}${nomePeriodo(e) ? ` · ${esc(nomePeriodo(e))}` : ""} · ${esc(TIPO[e.tipo] ?? e.tipo)}${e.destaque ? " · Destaque" : ""}</div>
        <div class="o-que">${esc(e.tema)}</div>
        ${e.resumo ? `<div class="detalhe">${esc(e.resumo)}</div>` : ""}
        ${(e.habilidades ?? []).length ? `<div class="meta">${(e.habilidades ?? []).map(chipHab).join("")}</div>` : ""}</li>`).join("\n")}</ol>` : `<p class="nota-lt">Sem registros desta turma no período escolhido.</p>`}
    </section>`;
    return `<section class="turma" id="turma-${esc(t.id)}"><div class="turma-cab"><h2>${esc(t.nome)}</h2><p>${esc(t.componente)}${ETAPA[t.etapa] ? ` · ${esc(ETAPA[t.etapa])}` : ""} · ${eT.length} registro(s) no ano · <a href="#linha-${esc(t.id)}">linha do tempo</a></p></div><div class="colunas">${colunas}</div>${linhaTempo}</section>`;
  }).join("\n");
  const periodoTxt = c.periodos.map((p) => p.nome).join(" e ");
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(cfg.titulo)} (mural por turma)</title><style>${CSS_MURAL}</style></head><body>
<header><div class="wrap"><span class="selo">MathLab Aulas Visuais</span>
<h1>${esc(cfg.titulo)}</h1>
<p class="sub">Mural por turma: cartões em colunas por bimestre, do mesmo diário que gera o livro e o documento. ${esc(d.professor?.nome ?? "")}${d.professor?.escola ? ` · ${esc(d.professor.escola)}` : ""} · Ano letivo ${esc(d.ano_letivo)} · ${esc(periodoTxt)}.</p>
<nav class="turmas" aria-label="Ir para a turma">${c.turmas.map((t) => `<a href="#turma-${esc(t.id)}">${esc(t.nome)}</a>`).join("")}</nav>
</div></header>
<main class="wrap">${secoesTurma}</main>
<footer>Gerado a partir do diário de aula do próprio professor. Não contém nomes de estudantes; avaliações aparecem no livro e no documento como contagens por item. Arquivo único, funciona offline.</footer>
</body></html>`;
}


  return { CFG_PADRAO, PERFIS, verificar, montarCorpo, montarHtml, montarFlipbook, montarMural, matriz, libPageFlip };
});
