/** Small Canvas 2D drawing primitives. All geometry is supplied explicitly. */
import { FONT_FAMILY } from "./core/labels.js";

export function clearCanvas(ctx,width,height,background="#fbfaf7"){ctx.save();ctx.fillStyle=background;ctx.fillRect(0,0,width,height);ctx.restore();}

export function drawGrid(ctx,v,{stepX=1,stepY=1,color="#e8e5df",lineWidth=1}={}){
 ctx.save();ctx.strokeStyle=color;ctx.lineWidth=lineWidth;
 for(let x=Math.ceil(v.xMin/stepX)*stepX;x<=v.xMax+1e-9;x+=stepX){const a=v.toScreen(x,v.yMin),b=v.toScreen(x,v.yMax);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
 for(let y=Math.ceil(v.yMin/stepY)*stepY;y<=v.yMax+1e-9;y+=stepY){const a=v.toScreen(v.xMin,y),b=v.toScreen(v.xMax,y);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
 ctx.restore();
}

/**
 * Eixos cartesianos. Por padrão também numera os eixos (tickFont em unidades de desenho).
 * Com labels:false só traça as linhas, e quem chama posiciona a numeração (ver examples/funcao-quadratica/layout.js).
 */
export function drawAxes(ctx,v,{color="#263548",labelColor="#263548",lineWidth=2,tickFont=14,labels=true}={}){
 ctx.save();ctx.strokeStyle=color;ctx.fillStyle=labelColor;ctx.lineWidth=lineWidth;
 if(v.yMin<=0&&v.yMax>=0){const a=v.toScreen(v.xMin,0),b=v.toScreen(v.xMax,0);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
 if(v.xMin<=0&&v.xMax>=0){const a=v.toScreen(0,v.yMin),b=v.toScreen(0,v.yMax);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
 if(labels){
  const {plot}=v;
  ctx.font=`${tickFont}px ${FONT_FAMILY}`;ctx.textAlign="center";ctx.textBaseline="top";
  for(let x=Math.ceil(v.xMin);x<=v.xMax;x++){if(Math.abs(x)<1e-9)continue;const p=v.toScreen(x,0);if(p.y>=plot.top&&p.y<=plot.bottom)ctx.fillText(String(x),p.x,p.y+7);}
  ctx.textAlign="right";ctx.textBaseline="middle";
  for(let y=Math.ceil(v.yMin);y<=v.yMax;y++){if(Math.abs(y)<1e-9)continue;const p=v.toScreen(0,y);if(p.x>=plot.left&&p.x<=plot.right)ctx.fillText(String(y),p.x-8,p.y);}
 }
 ctx.restore();
}

export function drawPolyline(ctx,points,{color="#1769aa",width=3,progress=1}={}){if(!points.length)return;const visible=Math.max(1,Math.ceil(points.length*Math.min(1,Math.max(0,progress))));ctx.save();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);for(let i=1;i<visible;i++)ctx.lineTo(points[i].x,points[i].y);ctx.stroke();ctx.restore();}

export function drawPoint(ctx,p,{color="#c44d36",radius=6,label="",labelSize=15,shape="circle"}={}){ctx.save();ctx.fillStyle=color;ctx.beginPath();if(shape==="diamond"){ctx.moveTo(p.x,p.y-radius*1.35);ctx.lineTo(p.x+radius*1.35,p.y);ctx.lineTo(p.x,p.y+radius*1.35);ctx.lineTo(p.x-radius*1.35,p.y);ctx.lineTo(p.x,p.y-radius*1.35);}else{ctx.arc(p.x,p.y,radius,0,Math.PI*2);}ctx.fill();if(label){ctx.fillStyle="#263548";ctx.font=`600 ${labelSize}px ${FONT_FAMILY}`;ctx.textAlign="left";ctx.textBaseline="bottom";ctx.fillText(label,p.x+10,p.y-8);}ctx.restore();}

export function drawText(ctx,text,x,y,{color="#263548",size=22,weight=600,align="left",baseline="middle",style="normal"}={}){ctx.save();ctx.fillStyle=color;ctx.font=`${style} ${weight} ${size}px ${FONT_FAMILY}`;ctx.textAlign=align;ctx.textBaseline=baseline;ctx.fillText(text,x,y);ctx.restore();}
