import test from 'node:test';
import assert from 'node:assert/strict';
import {SpriteClock} from '../sprite-clock.js';

test('25 fps troca a cada 40ms e mantém o ciclo de seis segundos',()=>{
 const clock=new SpriteClock(150,25);
 assert.equal(clock.tick(0),0);
 assert.equal(clock.tick(39),0);
 assert.equal(clock.tick(40),1);
 assert.equal(clock.tick(1960),49);
 assert.equal(clock.tick(2000),50);
 assert.equal(clock.tick(5960),149);
 assert.equal(clock.tick(6000),0);
});

test('8 fps mantém cada quadro por 125ms e repete o ciclo',()=>{
 const clock=new SpriteClock(6,8);
 assert.equal(clock.tick(0),0);
 assert.equal(clock.tick(124),0);
 assert.equal(clock.tick(125),1);
 assert.equal(clock.tick(625),5);
 assert.equal(clock.tick(750),0);
});
test('pausa preserva quadro e retoma sem pular o tempo oculto',()=>{
 const clock=new SpriteClock(6,8);
 clock.tick(0);clock.tick(200);
 assert.equal(clock.tick(300,true),1);
 assert.equal(clock.tick(10000,true),1);
 assert.equal(clock.tick(10016),1);
 assert.equal(clock.tick(10050),2);
});
test('retorno de aba suspensa conserva posição mesmo sem ticks durante a pausa',()=>{
 const clock=new SpriteClock(48,8);
 clock.tick(0);clock.tick(500);
 clock.resetTimestamp();
 assert.equal(clock.tick(65000),4);
 assert.equal(clock.tick(65125),5);
});
