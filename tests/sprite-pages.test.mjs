import test from 'node:test';
import assert from 'node:assert/strict';
import {SpritePages} from '../sprite-pages.js';

test('mantém apenas página atual e próxima, liberando a anterior',async()=>{
 const closed=[];const loaded=[];
 const pages=new SpritePages(3,async i=>{loaded.push(i);return {close:()=>closed.push(i)};});
 await pages.ready(0);
 assert.deepEqual(loaded,[0,1]);
 assert.ok(pages.select(0));
 await pages.ready(1);
 assert.deepEqual(closed,[0]);
 assert.deepEqual(loaded,[0,1,2]);
 await pages.ready(2);
 assert.deepEqual(closed,[0,1]);
 assert.deepEqual(loaded,[0,1,2,0]);
 pages.dispose();
 assert.equal(closed.length,4);
});
test('decodificação que termina após troca de paciente é descartada',async()=>{
 let finish;let closed=0;
 const pages=new SpritePages(1,()=>new Promise(resolve=>{finish=resolve;}));
 const pending=pages.ready(0);
 pages.dispose();
 finish({close:()=>closed++});
 await pending;
 assert.equal(closed,1);
 assert.equal(pages.select(0),null);
});
