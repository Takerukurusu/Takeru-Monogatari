// This module has no browser dependencies. The builder embeds the same code in the offline game.
export const prerequisites=[[],[0],[0],[1,2],[1],[2],[4],[5],[3,6,7]]
export const rewards=[30,30,30,80,30,30,80,80,200]
export const dateOf=d=>new Date(Date.UTC(2000,0,1+d)).toISOString().slice(0,10)
export const level=xp=>Math.floor((1+Math.sqrt(1+xp*.08))/2)
export const cycle=d=>Math.floor(d/7)
export function fresh(name){
 if(typeof name!=='string'||!name.trim()||name.length>24||/[<>\x00-\x1f]/.test(name))throw Error('name')
 return {name:name.trim(),day:0,exp:0,coins:600,km:0,service:0,active:[],done:[],stats:Array(9).fill(0),events:[]}
}
export function allowed(s,i){return prerequisites[i].every(x=>s.done.includes(x))&&!s.done.includes(i)&&!s.active.includes(i)}
export function apply(s,op,n=0){
 if(s.events.length>=50000)throw Error('limit')
 if(op!=='memo'&&!Number.isSafeInteger(n)||op!=='memo'&&(n<0||n>999999))throw Error('amount')
 const day=s.day
 switch(op){
 case 'memo':
  if(typeof n!=='string'||!n.trim()||n.length>120)throw Error('invalid')
  break
 case 'take':
  if(n>8||!allowed(s,n))throw Error('locked')
  s.active.push(n);break
 case 'finish':
  if(!s.active.includes(n)||s.done.includes(n))throw Error('locked')
  s.active.splice(s.active.indexOf(n),1);s.done.push(n);s.stats[n]++;s.exp+=rewards[n];s.coins+=rewards[n];break
 case 'advance':
  if(n<1||n>31||day+n>36524)throw Error('range')
  if(cycle(day+n)!==cycle(day)){s.active=[];s.done=[]}
  s.day+=n;break
 case 'income':case 'expense':
  if(!n||op==='expense'&&n>s.coins)throw Error('amount')
  s.coins+=op==='income'?n:-n;break
 case 'ride':
  if(!n||n>500||s.coins<n||s.km+n-s.service>1500)throw Error('ride')
  s.coins-=n;s.km+=n;break
 case 'service':
  if(n!==0||s.coins<80||s.km===s.service)throw Error('amount')
  s.coins-=80;s.service=s.km;break
 default:throw Error('invalid')
 }
 s.events.push([op,n,day])
}
export function replay(name,events){
 if(!Array.isArray(events)||events.length>50000)throw Error('size')
 const state=fresh(name)
 for(const row of events){
  if(!Array.isArray(row)||row.length!==3||row[2]!==state.day)throw Error('order')
  apply(state,row[0],row[1])
 }
 return state
}
// FNV-1a detects accidental local corruption. It does not authenticate a save.
function sum(value){
 const str=JSON.stringify(value)
 let h=2166136261
 for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619)
 return (h>>>0).toString(16)
}
export function pack(state,rev){
 const data={format:'NORTH-PLAY/2',rev,name:state.name,events:state.events}
 return JSON.stringify({data,check:sum(data)})
}
export function inspect(raw){
 if(typeof raw!=='string'||raw.length>40000000)throw Error('size')
 const {data,check}=JSON.parse(raw)
 if(!data||!['NORTH-PLAY/1','NORTH-PLAY/2'].includes(data.format)||check!==sum(data)||!Number.isSafeInteger(data.rev)||data.rev<1)throw Error('invalid')
 const events=data.format==='NORTH-PLAY/1'?data.actions:data.events
 return {state:replay(data.name,events),rev:data.rev,format:data.format}
}
export const keys=['north-island-lab-v2-a','north-island-lab-v2-b']
export function banks(store){
 return keys.map(key=>{
  const raw=store.getItem(key)
  if(raw===null)return {key,status:'empty'}
  try{return {key,status:'valid',...inspect(raw)}}catch{return {key,status:'bad'}}
 }).sort((a,b)=>(b.rev||0)-(a.rev||0))
}
export function save(store,expected,state){
 const [last,other]=banks(store)
 if((last.rev||0)!==expected)throw Error('conflict')
 if(!Number.isSafeInteger(expected+1))throw Error('range')
 const raw=pack(state,expected+1)
 inspect(raw)
 const key=last.rev?other.key:last.key
 store.setItem(key,raw)
 if(store.getItem(key)!==raw)throw Error('storage')
 return expected+1
}
export function report(s,year=dateOf(s.day).slice(0,4)){
 const cutoff=dateOf(s.day).slice(5)
 const count=y=>{
  const axes=Array(9).fill(0)
  let income=0,cost=0,km=0,xp=0
  for(const [op,n,d] of s.events){
   const date=dateOf(d)
   if(date.slice(0,4)!==String(y)||date.slice(5)>cutoff)continue
   if(op==='finish'){axes[n]++;xp+=rewards[n];income+=rewards[n]}
   if(op==='income')income+=n
   if(op==='expense'||op==='ride')cost+=n
   if(op==='ride')km+=n
   if(op==='service')cost+=80
  }
  return {axes,income,cost,km,xp}
 }
 const now=count(year),before=Number(year)>2000?count(Number(year)-1):null
 return {...now,before}
}
