import test from 'node:test';
import assert from 'node:assert/strict';
import {blendFacePixels,ellipseMask} from '../face-blend.js';
const flat=(w,h,value)=>new Uint8ClampedArray(Array.from({length:w*h},()=>[value,value,value,255]).flat());
test('pele da imagem mais clara não cria uma área iluminada no quadro atual',()=>{
 const target=flat(21,15,90),source=flat(21,15,180),mask=ellipseMask(21,15);
 const result=blendFacePixels(target,source,21,15,mask);
 assert.deepEqual(result,target);
});
test('transfere o detalhe da expressão mantendo pixels externos e transparência',()=>{
 const w=21,h=15,target=flat(w,h,120),source=flat(w,h,160),mask=ellipseMask(w,h);
 for(let y=6;y<9;y++)for(let x=8;x<13;x++)for(let c=0;c<3;c++)source[(y*w+x)*4+c]=50;
 const result=blendFacePixels(target,source,w,h,mask);
 assert.ok(result[(7*w+10)*4]<50);
 for(let i=0;i<w*h;i++){
  assert.equal(result[i*4+3],target[i*4+3]);
  if(mask[i]===0)assert.deepEqual(result.slice(i*4,i*4+4),target.slice(i*4,i*4+4));
 }
});
