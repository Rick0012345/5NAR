// Transfer facial detail while matching the illumination of the current sprite.
export function ellipseMask(width,height){
 const mask=new Float32Array(width*height),rx=(width-2)/2,ry=(height-2)/2;
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
  const radius=Math.hypot((x-(width-1)/2)/rx,(y-(height-1)/2)/ry);
  const weight=Math.max(0,Math.min(1,(1-radius)*Math.min(rx,ry)/2));
  mask[y*width+x]=weight*weight*(3-2*weight);
 }
 return mask;
}
export function blendFacePixels(target,source,width,height,mask){
 const correction=new Float32Array(width*height*3);
 const result=new Uint8ClampedArray(target);
 for(let i=0;i<width*height;i++)for(let c=0;c<3;c++)correction[i*3+c]=target[i*4+c]-source[i*4+c];
 // Solve a harmonic color correction with the live skin as the fixed boundary.
 // Small patches keep this CPU operation independent of the main canvas readback.
 for(let pass=0;pass<64;pass++)for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
  const i=y*width+x;if(mask[i]===0)continue;
  for(let c=0;c<3;c++){
   const k=i*3+c;
   correction[k]=(correction[k-3]+correction[k+3]+correction[k-width*3]+correction[k+width*3])*.25;
  }
 }
 for(let i=0;i<width*height;i++)if(mask[i]>0)for(let c=0;c<3;c++){
  const value=source[i*4+c]+correction[i*3+c];
  result[i*4+c]=target[i*4+c]+(value-target[i*4+c])*mask[i];
 }
 return result;
}

export function createFacePatch(face,frameWidth,frameHeight,center,rx,ry){
 const x=Math.floor((center[0]-rx)*frameWidth)-1,y=Math.floor((center[1]-ry)*frameHeight)-1;
 const width=Math.ceil(rx*frameWidth*2)+2,height=Math.ceil(ry*frameHeight*2)+2;
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const context=canvas.getContext('2d',{willReadFrequently:true});context.imageSmoothingEnabled=false;
 context.drawImage(face,-x,-y,frameWidth,frameHeight);
 const source=context.getImageData(0,0,width,height).data;
 const mask=ellipseMask(width,height);
 const cache=new Map();
 return {
  draw(destination,sheet,rect,offset){
   const dx=offset?.[0]||0,dy=offset?.[1]||0;
   const key=`${rect.pageIndex}:${rect.x}:${rect.y}:${dx}:${dy}`;
   let target=cache.get(key);
   if(!target){
    context.clearRect(0,0,width,height);
    context.drawImage(sheet,rect.x+x+dx,rect.y+y+dy,width,height,0,0,width,height);
    target=context.getImageData(0,0,width,height);
    target.data.set(blendFacePixels(target.data,source,width,height,mask));
    cache.set(key,target);
   }
   context.putImageData(target,0,0);
   destination.drawImage(canvas,x+dx,y+dy);
  }
 };
}
