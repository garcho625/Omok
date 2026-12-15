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
