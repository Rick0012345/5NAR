import {clockFrames} from './clock-time.js';
const load=src=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>image.decode().then(()=>resolve(image),reject);image.onerror=reject;image.src=src;});
export async function loadClockSprites(){
 const [dial,hour,minute,second]=await Promise.all(['clean','hour','minute','second'].map(kind=>load(`assets/sprites-v2/clock-${kind}.png`)));
 let last='';
 return {
  draw(context,elapsed,base){
   const frames=clockFrames(elapsed),key=JSON.stringify(frames);
   if(key===last)return frames;
   context.drawImage(dial,847,24,136,140,847,24,136,140);
   for(const [kind,sheet] of [['hour',hour],['minute',minute],['second',second]]){
    const frame=frames[kind];
    context.drawImage(sheet,(frame%10)*128,Math.floor(frame/10)*128,128,128,851,30,128,128);
   }
   context.drawImage(base,911,90,8,8,911,90,8,8);
   last=key;return frames;
  },
  dispose(){for(const image of [dial,hour,minute,second])image.removeAttribute('src');}
 };
}
