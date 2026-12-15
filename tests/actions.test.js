import test from 'node:test'
import assert from 'node:assert/strict'
import {create,act,remaining,finish} from '../game.js'
function game(...ids){
 const g=create();g.phase='play';g.players[1].gift=g.players[2].gift='none'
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
import {simulate,tick} from '../game.js'
for(const id of ['shake','flick'])test(id+' 충돌 및 중복 방지',()=>{
 const g=game(id)
 g.board.splice(10,5,1,2,2,2,2)
 assert.ok(act(g,{type:'use',id,i:10,dx:5,dy:0}))
 assert.ok(!place(g,2))
 const {result,lost,frames}=simulate(g.board,g.shot,true)
 assert.equal(result.filter(Boolean).length+lost.length,5)
 if(id==='flick')assert.ok(lost.includes(14))
 assert.equal(frames.length,72)
 tick(g,1800);assert.deepEqual(g.board,result)
})
test('특수승리가 사목보다 우선',()=>{
 const g=game('corners','four')
 for(const i of [0,14,210,221,222,223])g.board[i]=1
 place(g,224);assert.equal(g.phase,'end');assert.equal(g.reason,'네 귀퉁이')
})
test('가짜 게임 동점 후 획득자 패배',()=>{
 const g=game();g.round=7;g.phase='draft';g.options=['fake_game']
 act(g,{type:'pick',id:'fake_game'});act(g,{type:'choose',id:'rps'})
 for(const i of [0,0,0,1])assert.ok(act(g,{type:'hand',i}))
 assert.equal(g.winner,2);assert.equal(g.phase,'end')
})
import {strike,cards,themes} from '../game.js'
test('50종과 테마 교체',()=>{
 assert.equal(Object.keys(cards).length,50)
 for(const t in themes){
  const g=create(t)
  assert.equal(cards[g.players[1].gift].theme,t)
  g.round=3;finish(g,0,'무');act(g,{type:'next'})
  assert.notEqual(g.theme,t)
 }
})
test('환경 투사체 방어와 반격',()=>{
 const g=game();g.players[1].gift='battlefield_bunker';g.players[2].gift='battlefield_counter'
 g.board[2]=1;g.board[9]=2
 strike(g,0,0);assert.equal(g.board[2],1)
 strike(g,0,0);assert.equal(g.board[2],0)
 strike(g,2,0);assert.ok(g.players[2].flags.counter)
})
