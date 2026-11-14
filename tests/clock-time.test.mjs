import test from 'node:test';
import assert from 'node:assert/strict';
import {clockFrames} from '../clock-time.js';
test('segundos avançam uma vez por segundo, sem acelerar o relógio',()=>{
 assert.deepEqual(clockFrames(0),{second:0,minute:20,hour:22});
 assert.equal(clockFrames(999).second,0);
 assert.equal(clockFrames(1000).second,1);
});
test('ao completar um minuto, os segundos voltam e os minutos avançam',()=>{
 assert.deepEqual(clockFrames(60000),{second:0,minute:21,hour:22});
 assert.deepEqual(clockFrames(40*60000),{second:0,minute:0,hour:25});
 assert.deepEqual(clockFrames(12*60*60000),clockFrames(0));
});
