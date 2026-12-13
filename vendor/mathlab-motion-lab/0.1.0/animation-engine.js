import { clearCanvas } from "./canvas2d.js";
/**
 * Deterministic Canvas renderer. renderAt(seconds) never reads wall-clock time.
 * logicalWidth/logicalHeight são as unidades de desenho; pixelRatio multiplica a resolução do bitmap
 * sem mudar as unidades. resize() permite que o desenho acompanhe o tamanho exibido.
 */
export function createAnimationEngine({canvas,sceneEngine,renderScene,background="#fbfaf7",logicalWidth=1920,logicalHeight=1080,pixelRatio=1}={}){
 if(!canvas||typeof canvas.getContext!=="function")throw new TypeError("canvas válido é obrigatório.");
 if(!sceneEngine||typeof sceneEngine.renderAt!=="function")throw new TypeError("sceneEngine válido é obrigatório.");
 if(typeof renderScene!=="function")throw new TypeError("renderScene deve ser uma função.");
 const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas 2D indisponível neste ambiente.");
 let width=logicalWidth,height=logicalHeight,ratio=pixelRatio;
 function validate(w,h,r){
  if(![w,h].every(Number.isFinite)||w<=0||h<=0)throw new RangeError("Dimensão lógica inválida.");
  if(!Number.isFinite(r)||r<=0)throw new RangeError("pixelRatio inválido.");
 }
 function apply(){canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);}
 validate(width,height,ratio);apply();
 function resize(w,h,r=ratio){validate(w,h,r);width=w;height=h;ratio=r;apply();}
 function renderAt(seconds){
  const state=sceneEngine.renderAt(seconds);
  if(typeof ctx.setTransform==="function")ctx.setTransform(ratio,0,0,ratio,0,0);
  clearCanvas(ctx,width,height,background);
  for(const scene of state.activeScenes)renderScene(ctx,scene,state);
  return state;
 }
 return Object.freeze({canvas,context:ctx,get width(){return width;},get height(){return height;},get pixelRatio(){return ratio;},duration:sceneEngine.duration,fps:sceneEngine.fps,renderAt,resize});
}
/** Playback adapter: rAF schedules paints; elapsed timestamp drives film time. */
export function createPlaybackController({renderAt,duration,requestFrame=globalThis.requestAnimationFrame?.bind(globalThis),cancelFrame=globalThis.cancelAnimationFrame?.bind(globalThis)}={}){
 if(typeof renderAt!=="function"||!Number.isFinite(duration)||duration<=0)throw new TypeError("renderAt e duration válidos são obrigatórios.");
 if(typeof requestFrame!=="function"||typeof cancelFrame!=="function")throw new Error("requestAnimationFrame e cancelAnimationFrame são necessários.");
 let frameId=null,playing=false,position=0,anchorTimestamp=null,anchorPosition=0;
 const paint=()=>renderAt(position);
 function tick(timestamp){if(!playing)return;if(anchorTimestamp===null)anchorTimestamp=timestamp;position=Math.min(duration,anchorPosition+Math.max(0,timestamp-anchorTimestamp)/1000);paint();if(position>=duration){playing=false;frameId=null;anchorTimestamp=null;return;}frameId=requestFrame(tick);}
 return Object.freeze({
  get currentTime(){return position;},get isPlaying(){return playing;},
  play(){if(playing)return;if(position>=duration)position=0;playing=true;anchorTimestamp=null;anchorPosition=position;frameId=requestFrame(tick);},
  pause(){if(!playing)return;playing=false;if(frameId!==null)cancelFrame(frameId);frameId=null;anchorTimestamp=null;},
  seek(seconds){if(!Number.isFinite(seconds))throw new TypeError("seek exige instante finito.");position=Math.min(duration,Math.max(0,seconds));anchorPosition=position;anchorTimestamp=null;paint();},
  restart(){this.pause();position=0;anchorPosition=0;paint();},
  dispose(){this.pause();}
 });
}
