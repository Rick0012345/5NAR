import {SpriteClock} from './sprite-clock.js';
import {frameRect} from './sprite-sheet.js';
import {SpritePages} from './sprite-pages.js';
import {createFacePatch} from './face-blend.js';
import {getPreloadedBlob} from './asset-loader.js';
let active=null;
let manifestPromise;
const manifest=()=>manifestPromise??=fetch('assets/sprites-v2/manifest.json').then(r=>{if(!r.ok)throw new Error('sprites');return r.json();}).catch(error=>{manifestPromise=null;throw error;});
const load=src=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>image.decode().then(()=>resolve(image),reject);image.onerror=reject;image.src=src;});
// Copy discrete source frames without deformation or interpolation.
export function wireActorMotion(actor){
 if(active?.actor===actor)return;
 active?.dispose();
 let disposed=false,request=0,lastKey='',onVisibility=()=>{},ownedImages=[],pagePool=null;
 const controller=new AbortController();
 const canvas=document.createElement('canvas');canvas.className='actor-motion';canvas.setAttribute('aria-hidden','true');
 const release=()=>{ownedImages.forEach(image=>image.removeAttribute('src'));ownedImages=[];};
 const state={actor,dispose(){disposed=true;controller.abort();pagePool?.dispose();cancelAnimationFrame(request);document.removeEventListener('visibilitychange',onVisibility);release();canvas.width=0;canvas.height=0;canvas.remove();actor.classList.remove('sprite-ready');if(active===state)active=null;}};
 active=state;
 manifest().then(data=>{
  const clip=data.patients?.[actor.dataset.portrait];
  if(!clip)return null;
  return Promise.all([Promise.all(clip.pages.map(async page=>{const cached=getPreloadedBlob(page.src);if(cached)return cached;const response=await fetch(page.src,{signal:controller.signal});if(!response.ok)throw new Error('sprite page');return response.blob();})),load(`assets/faces-v1/${actor.dataset.portrait}.png`)]).then(images=>({clip,images}));
 }).then(async result=>{
  if(!result)return;
  const {clip,images:[sources,face]}=result;
  ownedImages=[face];
  if(disposed||!actor.isConnected){release();return;}
  pagePool=new SpritePages(sources.length,index=>createImageBitmap(sources[index]));
  await pagePool.ready(0);
  if(disposed||!actor.isConnected){state.dispose();return;}
  const width=clip.frameWidth,height=clip.frameHeight;
  canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d');if(!context)return;
  actor.append(canvas);
  const clock=new SpriteClock(clip.frameCount,clip.fps);
  onVisibility=()=>clock.resetTimestamp();
  document.addEventListener('visibilitychange',onVisibility);
  const style=getComputedStyle(actor);
  const point=name=>parseFloat(style.getPropertyValue(name))/100;
  const eye=[point('--eye-x'),point('--eye-y')],mouth=[point('--mouth-x'),point('--mouth-y')];
  const blinkDuration=parseFloat(style.getPropertyValue('--blink-duration'))*1000;
  const eyesPatch=createFacePatch(face,width,height,eye,.105,.025);
  const mouthPatch=createFacePatch(face,width,height,mouth,.06,.025);
  function render(now){
   if(!actor.isConnected){state.dispose();return;}
   const paused=document.hidden||document.documentElement.classList.contains('motion-off');
   const frame=clock.tick(now,paused);
   const blink=!paused&&(clock.elapsed%blinkDuration)>blinkDuration-220;
   const speaking=!paused&&actor.classList.contains('is-speaking');
   const key=`${frame}:${blink}:${speaking}`;
   if(key!==lastKey){
    const rect=frameRect(clip,frame);
    const sheet=pagePool.select(rect.pageIndex);
    if(pagePool.error){state.dispose();return;}
    if(!sheet){request=requestAnimationFrame(render);return;}
    context.clearRect(0,0,width,height);context.imageSmoothingEnabled=false;
    context.drawImage(sheet,rect.x,rect.y,width,height,0,0,width,height);
    const offset=clip.faceOffsets?.[frame];
    if(blink)eyesPatch.draw(context,sheet,rect,offset);
    if(speaking)mouthPatch.draw(context,sheet,rect,offset);
    canvas.dataset.frame=String(frame);canvas.dataset.fps=String(clip.fps);
    canvas.dataset.page=String(rect.pageIndex);
    canvas.dataset.speaking=String(speaking);canvas.dataset.blink=String(blink);
    actor.classList.add('sprite-ready');lastKey=key;
   }
   request=requestAnimationFrame(render);
  }
  request=requestAnimationFrame(render);
 }).catch(()=>{state.dispose();});
}
