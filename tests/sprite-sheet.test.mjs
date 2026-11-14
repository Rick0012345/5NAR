import test from 'node:test';
import assert from 'node:assert/strict';
import {frameRect} from '../sprite-sheet.js';

const clip={frameWidth:560,frameHeight:700,frameCount:150,pages:[0,50,100].map(firstFrame=>({firstFrame,frameCount:50,columns:10}))};
test('quadros continuam corretamente entre as três páginas da animação',()=>{
 assert.deepEqual(frameRect(clip,49),{pageIndex:0,x:5040,y:2800,width:560,height:700});
 assert.deepEqual(frameRect(clip,50),{pageIndex:1,x:0,y:0,width:560,height:700});
 assert.deepEqual(frameRect(clip,100),{pageIndex:2,x:0,y:0,width:560,height:700});
 assert.deepEqual(frameRect(clip,149),{pageIndex:2,x:5040,y:2800,width:560,height:700});
});
test('não permite ler um quadro fora da sequência',()=>{
 assert.throws(()=>frameRect(clip,150),RangeError);
 assert.throws(()=>frameRect(clip,-1),RangeError);
});
