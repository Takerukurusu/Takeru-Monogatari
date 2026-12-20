import {funds} from '../../sites-v23/app/data.ts'
export function finance(all,day){
 const flow=funds(all,day).cashflow
 const months=Array.from({length:12},(_,i)=>day.slice(0,4)+'-'+String(i+1).padStart(2,'0')).filter(m=>m<=day.slice(0,7))
 const [income,cost]=months.reduce(([a,b],m)=>{const [x,y]=flow(m);return [a+x,b+y]},[0,0])
 return {income,cost,netFlow:income-cost}
}
