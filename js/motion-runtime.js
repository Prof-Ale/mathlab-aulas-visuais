import { createSceneEngine } from "../vendor/mathlab-motion-lab/0.1.0/scene-engine.js";
import { createAnimationEngine, createPlaybackController } from "../vendor/mathlab-motion-lab/0.1.0/animation-engine.js";
import { drawAxes, drawGrid, drawPoint, drawPolyline, drawText } from "../vendor/mathlab-motion-lab/0.1.0/canvas2d.js";
import { createViewport, sampleFunction } from "../vendor/mathlab-motion-lab/0.1.0/core/geometry.js";
import { wrapText, createMeasure } from "../vendor/mathlab-motion-lab/0.1.0/core/labels.js";

const COLORS = Object.freeze({ ink: "#172b4d", muted: "#536273", blue: "#1769aa", gold: "#d18a24", green: "#21865b", red: "#c44d36", grid: "#e8e5df" });
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const finite = (v, fallback) => Number.isFinite(v) ? v : fallback;

function drawDeclarativeElement(ctx, element, progress) {
  if (!element || typeof element !== "object") return;
  const color = typeof element.color === "string" ? element.color : COLORS.blue;
  const width = finite(element.width, 3);
  if (element.type === "text") {
    drawText(ctx, String(element.text || ""), finite(element.x, 80), finite(element.y, 120), {
      color, size: finite(element.size, 28), weight: finite(element.weight, 600),
      align: element.align || "left", baseline: element.baseline || "middle"
    });
  } else if (element.type === "line") {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width;
    if (element.dash === true) ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(finite(element.x1, 0), finite(element.y1, 0));
    ctx.lineTo(finite(element.x2, 0), finite(element.y2, 0)); ctx.stroke(); ctx.restore();
  } else if (element.type === "circle") {
    ctx.save(); ctx.beginPath(); ctx.arc(finite(element.x, 0), finite(element.y, 0), Math.max(0, finite(element.radius, 8)), 0, Math.PI * 2);
    if (element.fill !== false) { ctx.fillStyle = element.fill || color; ctx.fill(); }
    if (element.stroke) { ctx.strokeStyle = element.stroke; ctx.lineWidth = finite(element.strokeWidth, 2); ctx.stroke(); }
    ctx.restore();
  } else if (element.type === "rect") {
    ctx.save(); const x=finite(element.x,0), y=finite(element.y,0), w=finite(element.width,0), h=finite(element.height,0);
    if (element.fill) { ctx.fillStyle=element.fill; ctx.fillRect(x,y,w,h); }
    if (element.stroke) { ctx.strokeStyle=element.stroke; ctx.lineWidth=finite(element.strokeWidth,2); ctx.strokeRect(x,y,w,h); }
    ctx.restore();
  } else if (element.type === "polyline" && Array.isArray(element.points)) {
    const pts = element.points.filter(p => p && Number.isFinite(p.x) && Number.isFinite(p.y));
    drawPolyline(ctx, pts, { color, width, progress: clamp(progress, 0, 1) });
  } else if (element.type === "point") {
    drawPoint(ctx, { x: finite(element.x,0), y: finite(element.y,0) }, {
      color, radius: finite(element.radius, 7), label: String(element.label || ""),
      shape: element.shape === "diamond" ? "diamond" : "circle"
    });
  }
}

function drawQuadraticGraph(ctx, graph, progress) {
  const a=finite(graph.a,1), b=finite(graph.b,0), c=finite(graph.c,0);
  const xMin=finite(graph.xMin,-5), xMax=finite(graph.xMax,5);
  const yMin=finite(graph.yMin,-5), yMax=finite(graph.yMax,10);
  const width=finite(graph.width,1680), height=finite(graph.height,760);
  /* Invariante Motion Lab: 7:3 entre px/unidade em x e em y (original
     x=280, y=120). Letterbox da área do gráfico dentro da caixa, via
     margens do viewport, sem mudar matemática, limites ou tempos. */
  const pad={left:100,right:60,top:130,bottom:70};
  const boxW=width-pad.left-pad.right, boxH=height-pad.top-pad.bottom;
  const unitY=Math.min(boxH/(yMax-yMin),boxW/((xMax-xMin)*7/3)), unitX=unitY*7/3;
  const plotW=unitX*(xMax-xMin), plotH=unitY*(yMax-yMin);
  const left=pad.left+(boxW-plotW)/2, top=pad.top+(boxH-plotH)/2;
  const viewport=createViewport({width,height,xMin,xMax,yMin,yMax,padding:{left,right:width-left-plotW,top,bottom:height-top-plotH}});
  drawGrid(ctx,viewport,{stepX:1,stepY:1,color:COLORS.grid,lineWidth:1});
  drawAxes(ctx,viewport,{color:COLORS.ink,lineWidth:2,tickFont:18});
  const points=sampleFunction(x=>a*x*x+b*x+c,xMin,xMax,361).map(p=>viewport.toScreen(p.x,p.y));
  drawPolyline(ctx,points,{color:COLORS.blue,width:5,progress});
  const delta=b*b-4*a*c;
  if (a!==0 && delta>=0 && graph.showRoots!==false) {
    const root1=(-b-Math.sqrt(delta))/(2*a), root2=(-b+Math.sqrt(delta))/(2*a);
    drawPoint(ctx,viewport.toScreen(root1,0),{color:COLORS.red,radius:10,label:"x₁"});
    if (Math.abs(root2-root1)>1e-8) drawPoint(ctx,viewport.toScreen(root2,0),{color:COLORS.red,radius:10,label:"x₂",shape:"diamond"});
  }
  if (a!==0 && graph.showVertex!==false) {
    const vx=-b/(2*a), vy=a*vx*vx+b*vx+c;
    drawPoint(ctx,viewport.toScreen(vx,vy),{color:COLORS.gold,radius:12,label:"Vértice"});
  }
  if (a!==0 && graph.showAxisOfSymmetry===true) {
    const vx=-b/(2*a), top=viewport.toScreen(vx,yMax), bottom=viewport.toScreen(vx,yMin);
    ctx.save();ctx.strokeStyle=COLORS.gold;ctx.lineWidth=3;ctx.setLineDash([14,10]);ctx.beginPath();ctx.moveTo(top.x,top.y);ctx.lineTo(bottom.x,bottom.y);ctx.stroke();ctx.restore();
  }
}

function renderScene(ctx, active, state, project, measure) {
  const original = project.scenes.find(scene => scene.id === active.id) || {};
  const data = active.data && typeof active.data === "object" ? active.data : (original.data && typeof original.data === "object" ? original.data : {});
  const w=1920, h=1080;
  ctx.save(); ctx.fillStyle = typeof data.background === "string" ? data.background : "#fbfaf7"; ctx.fillRect(0,0,w,h); ctx.restore();

  if (data.graph && data.graph.type === "quadratic") drawQuadraticGraph(ctx,data.graph,active.progress);
  if (Array.isArray(data.elements)) data.elements.forEach(el => drawDeclarativeElement(ctx,el,active.progress));

  const title = String(data.title || project.metadata.title || "Animação didática");
  const titleLines = wrapText(title, 1680, text => measure(text, 48, 700));
  titleLines.slice(0,2).forEach((line,i)=>drawText(ctx,line,120,70+i*62,{size:48,weight:700,color:COLORS.ink}));
  const content = Array.isArray(original.content) ? original.content : [];
  const hasGraph = !!(data.graph && data.graph.type === "quadratic");
  const hasElements = Array.isArray(data.elements) && data.elements.length>0;
  const body = content.length ? content : [original.textEquivalent || original.pedagogicalPurpose || active.id];
  const bodyX = hasGraph || hasElements ? 120 : 180;
  const bodyY = hasGraph || hasElements ? 930 : 330;
  body.slice(0,4).forEach((line,i)=>drawText(ctx,String(line),bodyX,bodyY+i*58,{size:34,weight:500,color:COLORS.muted}));
  drawText(ctx,project.learning.stage || "",120,1030,{size:22,weight:600,color:COLORS.muted});
  ctx.save();ctx.fillStyle="#e1e7ef";ctx.fillRect(120,1060,1680,8);ctx.fillStyle=COLORS.gold;ctx.fillRect(120,1060,1680*clamp(active.progress,0,1),8);ctx.restore();
}

export function createMotionRuntime(canvas, project, options = {}) {
  if (!canvas || typeof canvas.getContext !== "function") throw new TypeError("Canvas de prévia obrigatório.");
  if (!project || project.contractVersion !== "0.1.0" || !Array.isArray(project.scenes)) throw new TypeError("Projeto Motion Lab 0.1.0 inválido.");
  const fps=finite(project.film && project.film.fps,30);
  const duration=finite(project.film && project.film.duration,1);
  const width=finite(project.film && project.film.width,1920);
  const height=finite(project.film && project.film.height,1080);
  const sceneEngine=createSceneEngine({fps,duration,scenes:project.scenes});
  const measure=createMeasure(canvas.getContext("2d"));
  const animationEngine=createAnimationEngine({
    canvas,sceneEngine,logicalWidth:width,logicalHeight:height,
    pixelRatio:Math.max(1,Math.min(2,finite(options.pixelRatio,typeof devicePixelRatio!=="undefined"?devicePixelRatio:1))),
    background:"#fbfaf7",
    renderScene:(ctx,active,state)=>renderScene(ctx,active,state,project,measure)
  });
  const textTarget=options.textTarget || null;
  const renderAt=(seconds)=>{
    const state=animationEngine.renderAt(seconds);
    if(textTarget){
      const active=state.activeScenes[0];
      const original=active && project.scenes.find(scene=>scene.id===active.id);
      textTarget.textContent=original ? [original.pedagogicalPurpose,original.textEquivalent,...(original.content||[])].filter(Boolean).join(" ") : "Nenhuma cena ativa neste instante.";
    }
    return state;
  };
  const controller=createPlaybackController({
    renderAt, duration,
    requestFrame:options.requestFrame,
    cancelFrame:options.cancelFrame
  });
  renderAt(0);
  return Object.freeze({
    duration,fps,sceneEngine,animationEngine,controller,renderAt,
    dispose(){controller.dispose();}
  });
}
