import test from "node:test";
import assert from "node:assert/strict";
import { createMotionRuntime } from "../js/motion-runtime.js";
import { readFile } from "node:fs/promises";

const fixture = JSON.parse(await readFile(new URL("./fixtures/motion-lab-quadratic-0.1.0.json", import.meta.url), "utf8"));

function mockCanvas() {
  const calls=[];
  const ctx={
    save(){},restore(){},setTransform(){},fillRect(...a){calls.push(["fillRect",...a]);},
    fillText(...a){calls.push(["fillText",...a]);},measureText(t){return {width:String(t).length*12};},
    beginPath(){},moveTo(){},lineTo(){},stroke(){},fill(){},arc(){},rect(){},clip(){},
    setLineDash(...a){calls.push(['setLineDash',...a]);},strokeRect(){},closePath(){},
    fillStyle:"",strokeStyle:"",lineWidth:1,font:"",textAlign:"left",textBaseline:"middle"
  };
  return {width:0,height:0,calls,getContext(){return ctx;}};
}

test("runtime distribuído usa a engine temporal oficial e desenha a primeira cena",()=>{
  const canvas=mockCanvas(), textTarget={textContent:""};
  const runtime=createMotionRuntime(canvas,fixture,{
    pixelRatio:1,textTarget,
    requestFrame:()=>1,cancelFrame:()=>{}
  });
  const state=runtime.renderAt(0);
  assert.equal(state.activeScenes.length,1);
  assert.equal(state.activeScenes[0].id,"opening");
  assert.ok(canvas.calls.some(x=>x[0]==="fillText"));
  assert.match(textTarget.textContent,/Função quadrática/);
  runtime.dispose();
});


test("runtime renderiza gráfico quadrático declarativo de uma cena",()=>{
  const project=structuredClone(fixture);
  project.scenes[0].data={
    title:"Parábola",
    graph:{type:"quadratic",a:1,b:-4,c:3,xMin:-1,xMax:5,yMin:-2,yMax:8}
  };
  const canvas=mockCanvas();
  const runtime=createMotionRuntime(canvas,project,{pixelRatio:1,requestFrame:()=>1,cancelFrame:()=>{}});
  runtime.renderAt(0);
  assert.ok(canvas.calls.filter(x=>x[0]==="fillText").length>2);
  assert.ok(canvas.calls.some(x=>x[0]==="fillRect"));
  runtime.dispose();
});


test("runtime revela raízes, vértice e eixo de simetria nas cenas previstas",()=>{
  const canvas=mockCanvas();
  const runtime=createMotionRuntime(canvas,fixture,{pixelRatio:1,requestFrame:()=>1,cancelFrame:()=>{}});
  runtime.renderAt(1);
  assert.equal(canvas.calls.some(x=>x[0]==="fillText"&&(x[1]==="x₁"||x[1]==="x₂")),false);
  canvas.calls.length=0;
  runtime.renderAt(26);
  assert.ok(canvas.calls.some(x=>x[0]==="fillText"&&x[1]==="x₁"));
  canvas.calls.length=0;
  runtime.renderAt(33);
  assert.ok(canvas.calls.some(x=>x[0]==="fillText"&&x[1]==="Vértice"));
  canvas.calls.length=0;
  runtime.renderAt(40);
  assert.ok(canvas.calls.some(x=>x[0]==="setLineDash"));
  runtime.dispose();
});

test("runtime rejeita projetos incompatíveis com o contrato",()=>{
  const canvas=mockCanvas();
  assert.throws(()=>createMotionRuntime(canvas,{contractVersion:"9.0.0",scenes:[],film:{}}),/inválido/);
});

test("manifesto identifica a origem versionada do runtime",async()=>{
  const manifest=JSON.parse(await readFile(new URL("../vendor/mathlab-motion-lab/0.1.0/manifest.json",import.meta.url),"utf8"));
  assert.equal(manifest.contractVersion,"0.1.0");
  assert.match(manifest.sourceRepository,/mathlab-motion-lab/);
  assert.equal(manifest.license,"MIT");
  assert.ok(manifest.files.includes("scene-engine.js"));
});
