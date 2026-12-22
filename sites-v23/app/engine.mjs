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
