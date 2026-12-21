// Test-only entry. Each Node process runs with a fictional profile.
import {blank,installProfile} from '../../sites-v23/app/data.ts'
export const axes=['语言','职业','经济','生活','创作','社交','知识','身体','定着']
export function setup(){
 installProfile({version:1,initialXp:0,seed:[{...blank,id:'mock-guide',title:'北岛向导',section:1}],
  translations:[],expenses:Array(11).fill(0),start:Array(6).fill(0),dates:Array(6).fill('1999-01-01')})
}
export function month(index,seed=41){
 if(!Number.isInteger(index)||index<0||index>=240||!Number.isSafeInteger(seed))throw Error('fixture range')
 let x=(seed+index*1009)>>>0
 const random=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/2**32)
 const date=new Date(Date.UTC(2000,index,15)).toISOString().slice(0,10)
 const row=(id,title,fields,award=0)=>({task:{...blank,id:'mock-'+index+'-'+id,title,date,...fields},stamp:date+'T03:00:00.000Z',award})
 const rows=axes.flatMap((name,i)=>{
  const task=row('goal-'+i,name+'练习',{xp:30,code:'axis-'+i,due:date})
  return random()<.45+(i%4)*.1?[task,{...task,task:{...task.task,status:2},award:30}]:[task]
 })
 const cost=500+Math.floor(random()*4000)
 rows.push(row('income','委托收入',{section:10,kind:6,cost:6000}),row('cost','旅行开销',{section:10,kind:7,cost}),
  row('bike','岛间巡游',{section:7,km:15000+index*120,kind:index%12?0:1}))
 return rows
}
export function years(count=3,seed=41){
 if(!Number.isInteger(count)||count<1||count>20)throw Error('fixture range')
 return Array.from({length:count*12},(_,i)=>month(i,seed))
}
