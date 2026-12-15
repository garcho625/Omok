import test from 'node:test'
import assert from 'node:assert/strict'
import {forbidden,winning} from '../game.js'
for(const d of [1,15,14,16])test('오목 방향 '+d,()=>{
 const b=Array(225).fill(0)
 for(let k=-2;k<=2;k++)b[112+k*d]=1
 assert.equal(winning(b,112,1).length,5)
 assert.ok(forbidden(b,112,1))
})
for(const p of [1,2])test('금수 '+p,()=>{
 const b=Array(225).fill(0)
 for(const d of [-1,1,15,-15])b[112+d]=p
 assert.match(forbidden(b,112,p),/3×3/)
 b[114]=b[142]=p
 assert.match(forbidden(b,112,p),/4×4/)
 b[110]=p
 assert.equal(forbidden(b,112,p),'')
 b[109]=p
 assert.match(forbidden(b,112,p),/장목/)
 assert.equal(forbidden(b,112,p,true),'')
})
