import test from 'node:test'
import assert from 'node:assert/strict'
import {create,act,remaining,finish} from '../game.js'
function game(...ids){
 const g=create();g.phase='play'
 for(const id of ids)g.players[1].owned[id]=1
 return g
}
const place=(g,i)=>act(g,{type:'place',i})
test('돌탑 승리와 턴',()=>{
 const g=game('tower','four');g.players[1].tower=true
 for(let i=0;i<5;i++){
  assert.ok(place(g,0))
  if(i<4){assert.ok(!place(g,0));place(g,20+2*i)}
 }
 assert.equal(g.winner,1)
})
test('격회와 재충전',()=>{
 const g=game('double','recharge','remove')
 assert.equal(remaining(g,1,'remove'),2)
 act(g,{type:'use',id:'double'})
 assert.equal(remaining(g,1,'double'),0)
 place(g,0);assert.equal(g.turn,1);place(g,2);assert.equal(g.turn,2)
 for(let r=2;r<=3;r++){
  finish(g,0,'무');act(g,{type:'next'})
  assert.equal(remaining(g,1,'double'),r-2)
 }
})
test('포획과 선봉',()=>{
 const g=game('capture','opening')
 g.board.splice(0,3,1,2,2)
 place(g,3);assert.deepEqual(g.board.slice(0,4),[1,0,0,1]);assert.equal(g.turn,1)
})
