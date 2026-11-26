import {SpriteClock} from './sprite-clock.js';
import {frameRect} from './sprite-sheet.js';
import {loadClockSprites} from './clock-sprites.js';
import {getPreloadedBlob} from './asset-loader.js';
let active=null;
let shiftElapsed=0;
const load=src=>new Promise((resolve,reject)=>{const image=new Image();const blob=getPreloadedBlob(src);const local=blob?URL.createObjectURL(blob):null;const release=()=>{if(local)URL.revokeObjectURL(local);};image.onload=()=>image.decode().then(()=>{release();resolve(image);},error=>{release();reject(error);});image.onerror=error=>{release();reject(error);};image.src=local||src;});

export function wireAmbientSprites(room){
 if(active?.room===room)return;
 active?.dispose();
 const canvas=document.createElement('canvas');
 canvas.className='room-art ambient-sprites';canvas.width=1536;canvas.height=1024;
 canvas.setAttribute('aria-hidden','true');
 const context=canvas.getContext('2d');
 if(!context)return;
 let disposed=false,request=0,last=-1,onVisibility=()=>{},images=[],wallClock=null;
 const release=()=>{images.forEach(image=>image.removeAttribute('src'));images=[];};
 const state={room,dispose(){disposed=true;cancelAnimationFrame(request);document.removeEventListener('visibilitychange',onVisibility);wallClock?.dispose();release();canvas.width=0;canvas.height=0;canvas.remove();if(active===state)active=null;}};
 active=state;
 fetch('assets/sprites-v2/plant.json').then(response=>{if(!response.ok)throw new Error('plant');return response.json();}).then(clip=>
  Promise.all(['assets/pixel-v2/room.png',clip.src].map(load)).then(loaded=>({clip,loaded}))
 ).then(async({clip,loaded:[base,sheet]})=>{
  images=[base,sheet];
  wallClock=await loadClockSprites().catch(()=>null);
  if(disposed||!room.isConnected){wallClock?.dispose();release();return;}
  context.imageSmoothingEnabled=false;
  context.drawImage(base,0,0,1536,1024);
  room.querySelector('.ambient-room').after(canvas);
  const clock=new SpriteClock(clip.frameCount,clip.fps);
  clock.elapsed=shiftElapsed;
  onVisibility=()=>clock.resetTimestamp();
  document.addEventListener('visibilitychange',onVisibility);
  function render(now){
   if(!room.isConnected){state.dispose();return;}
   const paused=document.hidden||document.documentElement.classList.contains('motion-off');
   const frame=clock.tick(now,paused);
   shiftElapsed=clock.elapsed;
   const hands=wallClock?.draw(context,clock.elapsed,base);
   if(hands){canvas.dataset.clockSecond=String(hands.second);canvas.dataset.clockMinute=String(hands.minute);canvas.dataset.clockHour=String(hands.hour);}
   if(frame!==last){
    const rect=frameRect(clip,frame),dest=clip.dest;
    // The opaque crop contains actual source-video frames, with a fixed background.
    context.drawImage(sheet,rect.x,rect.y,rect.width,rect.height,dest.x,dest.y,dest.width,dest.height);
    canvas.dataset.frame=String(frame);canvas.dataset.fps=String(clip.fps);last=frame;
   }
   request=requestAnimationFrame(render);
  }
  request=requestAnimationFrame(render);
 }).catch(()=>{state.dispose();}); // Keep the approved room if an asset is unavailable.
}
