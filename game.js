export const cells=Array.from({length:225},(_,i)=>i)
export const stars=[48,56,112,168,176], corners=[0,14,210,224]
export const valid=i=>Number.isInteger(i)&&i>=0&&i<225
export const x=i=>i%15,y=i=>Math.floor(i/15)
export const pos=(a,b)=>a<0||a>14||b<0||b>14?-1:b*15+a
const dirs=[[1,0],[0,1],[1,1],[1,-1]]
const offset=(i,[a,b],d)=>pos(x(i)+a*d,y(i)+b*d)
export const distance=(i,j)=>Math.max(Math.abs(x(i)-x(j)),Math.abs(y(i)-y(j)))
export function line(b,i,p,d){
 const result=[i]
 for(const sign of [-1,1]){
  for(let k=sign;b[offset(i,d,k)]===p;k+=sign)
   result[sign<0?'unshift':'push'](offset(i,d,k))
 }
 return result
}
// A threat is counted once per axis. The center is the hypothetical stone.
export function forbidden(b,i,p,free=false){
 if(!valid(i)||b[i]) return '빈 교차점을 선택하세요'
 if(free)return ''
 let three=0,four=0,win=false
 for(const d of dirs){
  const n=line(b,i,p,d).length
  if(n>5)return '장목 금지'
  if(n===5)win=true
  let s=''
  for(let k=-5;k<=5;k++){
   const v=b[offset(i,d,k)]
   s+=!k||v===p?'o':v===0?'.':'#'
  }
  let a=false,f=false
  for(let j=1;j<=5;j++){
   const w=s.slice(j,j+5)
   if(!w.includes('#')&&w.split('o').length===5&&s[j-1]!=='o'&&s[j+5]!=='o')f=true
   const z=s.slice(j,j+6)
   if(z[0]==='.'&&z[5]==='.'&&!z.includes('#')&&z.split('o').length===4&&s[j-1]!=='o'&&s[j+6]!=='o')a=true
  }
  if(f)four++
  else if(a)three++
 }
 return win?'':four>=2?'4×4 금지':three>=2?'3×3 금지':''
}
export function winning(b,i,p,has=()=>false){
 for(const [k,d] of dirs.entries()){
  const path=line(b,i,p,d)
  if(path.length===5||path.length>5&&has('rulebreaker')||path.length===4&&(has('four')||k>=2&&has('diagonal')))return path
 }
}
export const cards={}
function define(rows,theme=''){
 for(const [id,name,icon,limit,desc,target=''] of rows)cards[id]={id,name,icon,limit,desc,target,theme}
}
define([
 ['tower','돌탑','♜','시작','첫 수 전 결정. 내 돌에 5층을 쌓으면 승리합니다. 일반·사목·대각선 승리 불가. 이동 효과는 양쪽 높이를 초기화합니다.'],
 ['double','두 번의 기회','Ⅱ','격회','획득 라운드부터 두 라운드 단위로 한 번, 이번 턴에 한 수를 더 둡니다.'],
 ['remove','돌 제거','⊖',1,'상대 돌 하나를 제거합니다.','enemy'],
 ['convert','전향','◑',1,'상대 돌 하나를 내 돌로 바꾸고 높이를 초기화합니다.','enemy'],
 ['relocate','돌 이동','↗',2,'내 돌 하나를 빈자리로 옮깁니다.','move'],
 ['four','사목','Ⅳ','지속','어느 방향이든 정확히 네 돌을 이으면 승리합니다.'],
 ['bomb','폭탄','✹',1,'지정한 칸과 상하좌우 한 칸의 모든 돌을 제거합니다.','cross'],
 ['triple','폭풍의 세수','Ⅲ','한번','이번 턴에 두 수를 더 둡니다.'],
 ['diagonal','대각선 특화','⤢','지속','대각선으로 정확히 네 돌을 이으면 승리합니다.'],
 ['row','행 제거','↔',1,'지정한 가로줄의 양쪽 돌을 모두 제거합니다.','row'],
 ['shake','바둑판 흔들기','≋',1,'판을 흔들어 모든 돌을 흩뜨립니다. 밖으로 튄 돌은 사라집니다.'],
 ['flick','알까기','➶','한번','내 돌에서 발사할 방향으로 끌어 놓으세요. 멀리 끌수록 강해집니다.','flick'],
 ['swap','위치 교환','⇄',1,'내 돌과 상대 돌을 하나씩 골라 서로 바꿉니다.','swap'],
 ['tornado','회오리','⟳',1,'지정한 중심 주변 3×3을 시계 방향으로 90도 돌립니다. 가장자리는 선택 불가.','rotate'],
 ['conveyor','컨베이어','⇥',1,'선택한 가로줄을 오른쪽으로 두 칸 순환 이동합니다.','row'],
 ['pioneer','개척자','⚑','지속','라운드 첫 외곽선 착수 시 한 번 더 둡니다.'],
 ['recharge','재충전','ϟ','지속','라운드 횟수형 증강마다 1회 추가합니다. 돌탑·두 번의 기회·폭풍의 세수·알까기 제외.'],
 ['rulebreaker','룰 브레이커','∞','지속','모든 금수를 무시하며 장목도 승리로 인정합니다.'],
 ['capture','포획','⊗','지속','직접 착수로 상대 돌 두 개를 양쪽에서 감싸면 그 두 돌을 제거합니다.'],
 ['opening','선봉','⚐','지속','라운드마다 내 첫 직접 착수 직후 한 번 더 둡니다.'],
 ['tempo','박자','♫','지속','라운드 내 매 6번째 직접 착수 직후 한 번 더 둡니다.'],
 ['twin','쌍둥이','◈','지속','라운드 첫 착수 때 점대칭 위치가 비고 합법이면 내 돌을 복제합니다.'],
 ['revenge','복수','♨','지속','직전 라운드 패배 시 첫 착수에 추가 1수를 얻습니다.'],
 ['outposts','전초기지','⚓','지속','매 라운드 첫 착수 직후 빈 비중앙 화점 하나에 합법인 내 돌을 보냅니다.'],
 ['diagonal_master','대각선의 달인','⤡','지속','대각선 3연결을 직접 만들면 라운드당 한 번 더 둡니다.'],
 ['center_bonus','중앙 보너스','◎','지속','중앙에 직접 착수하면 라운드당 한 번 더 둡니다.'],
 ['survivor','생존자','♧','지속','상대 효과로 라운드 중 처음 제거된 내 돌 하나를 빈 인접 칸에 합법이면 복구합니다.'],
 ['fake_game','가짜 게임','♠','특수','7라운드에 한 명만 획득. 가위바위보 또는 알까기로 전체 승부를 정합니다.'],
 ['corners','네 귀퉁이','⛶','특수','네 모서리를 모두 점령하면 즉시 전체 승리합니다.'],
 ['stars','별의 계승자','★','특수','화점 5개를 모두 차지하면 전체 승리합니다. 등장 가중치 0.08.'],
 ['harvest','파괴의 왕관','♛','특수','획득 이후 내 효과로 상대 돌 10개 제거 시 전체 승리합니다. 환경 피해 제외. 1·4라운드 한정.'],
 ['streak','연승 특수승리','♕','특수','획득 이후 3라운드 연속 승리하면 전체 승리합니다.']
])
export const sides=[1,2], color=p=>['무승부','흑돌','백돌'][p]
const random=list=>list[Math.floor(Math.random()*list.length)]
export const has=(g,p,id)=>Object.hasOwn(g.players[p].owned,id)||g.players[p].gift===id
function player(){return {owned:{},score:0,run:0,chain:0,kills:0}}
export function create(theme='summer'){
 const g={theme,round:0,players:[null,player(),player()],version:0,previous:0}
 begin(g)
 return g
}
export function offer(g,p,old=[]){
 const pool=Object.values(cards).filter(c=>!c.theme&&!has(g,p,c.id)&&!old.includes(c.id)
 &&(c.id!=='fake_game'||g.round===7&&!has(g,3-p,c.id))&&(c.id!=='harvest'||g.round<7))
 const result=[]
 for(let j=0;j<3;j++){
  const weight=c=>c.id==='stars'?0.08:1
  let n=Math.random()*pool.reduce((s,c)=>s+weight(c),0)
  result.push(pool.splice(pool.findIndex(c=>(n-=weight(c))<=0),1)[0].id)
 }
 return result
}
function begin(g){
 g.round++
 Object.assign(g,{board:cells.map(()=>0),height:{},last:-1,turn:g.round%2?1:2,phase:'play',extra:0,aim:'',winner:0,reason:'',path:[],shot:null,fx:null,time:10000,weather:30000,queue:[],options:[],moves:0})
 for(const p of sides){
  Object.assign(g.players[p],{used:{},tower:false,count:0,clock:300000,flags:{}})
 }
 if([1,4,7].includes(g.round)){
  g.phase='draft';g.turn=1;g.options=offer(g,1);g.rolled=false
 }else prepare(g)
}
function prepare(g){
 g.queue=sides.filter(p=>has(g,p,'tower'))
 g.phase=g.queue.length?'tower':'play'
 g.turn=g.queue[0]||(g.round%2?1:2)
 g.options=[]
}
export function finish(g,p,reason,whole=false){
 g.winner=p;g.reason=reason;g.aim='';g.shot=null
 if(!whole){
  g.previous=p
  for(const s of sides){
   const u=g.players[s]
   u.run=p===s?u.run+1:0
   u.chain=p===s&&has(g,s,'streak')?u.chain+1:0
  }
  if(p)g.players[p].score++
  if(p&&g.players[p].chain>=3){whole=true;g.reason='연승 특수승리'}
  else if(g.round===10){
   const diff=g.players[1].score-g.players[2].score
   g.winner=diff>0?1:diff<0?2:0
   g.reason='최종 점수 · 마지막 라운드 '+(p?color(p)+' 승리':'무승부')+' ('+reason+')'
  }
 }
 g.phase=whole||g.round===10?'end':'round'
}
function pass(g){g.turn=3-g.turn;g.extra=0;g.aim='';g.time=10000}
export const legal=(g,i,p=g.turn)=>valid(i)&&((g.players[p].tower&&g.board[i]===p)||!forbidden(g.board,i,p,has(g,p,'rulebreaker')))
function judge(g,p){
 for(const s of [p,3-p]){
  const u=g.players[s]
  for(const i of cells)if(g.board[i]===s){
   const path=u.tower?(g.height[i]>=5?[i]:null):winning(g.board,i,s,id=>has(g,s,id))
   if(path){g.path=path;finish(g,s,u.tower?'돌탑':path.length===4?'사목':'오목');return true}
  }
 }
 if(!cells.some(i=>legal(g,i,p)||legal(g,i,3-p))){finish(g,0,'둘 곳 없음');return true}
 return false
}
function step(g,a,p){
 const u=g.players[p],{type,id,i}=a
 if(g.phase==='round'&&type==='next'){begin(g);return true}
 if(g.phase==='draft'){
  if(type==='roll'&&!g.rolled){g.options=offer(g,p,g.options);g.rolled=true;return true}
  if(type!=='pick'||!g.options.includes(id))return false
  u.owned[id]=g.round
  if(p===1){g.turn=2;g.options=offer(g,2);g.rolled=false}
  else prepare(g)
  return true
 }
 if(g.phase==='tower'&&type==='tower'&&typeof a.on==='boolean'){
  u.tower=a.on;g.queue.shift()
  g.turn=g.queue[0]||(g.round%2?1:2)
  if(!g.queue.length)g.phase='play'
  return true
 }
 if(g.phase!=='play'||g.shot)return false
 if(type!=='place'||!legal(g,i))return false
 if(g.board[i])g.height[i]=(g.height[i]||1)+1
 g.board[i]=p;g.last=i;g.moves++;u.count++
 if(!judge(g,p)){
  if(g.extra>0){g.extra--;g.time=10000}
  else pass(g)
 }
 return true
}
export function act(g,a,p=g.turn){
 if(!a||p!==g.turn||!sides.includes(p)||!step(g,a,p))return false
 g.version++
 return true
}
