// Only fictional goals carry axis codes. Missing evidence stays null.
import {axes} from './world.mjs'
const rate=rows=>rows.length?Math.round(100*rows.filter(t=>t.status===2).length/rows.length):null
export function analyze(view,goals=axes.map((name,i)=>({name,axis:i,target:75}))){
 const year=Number(view.day.slice(0,4)),month=view.day.slice(5,7)
 const period=y=>view.tasks.active.filter(t=>t.date.startsWith(y+'-')&&t.date.slice(5,7)<=month)
 const now=period(year),prior=period(year-1)
 const dimensions=axes.map((name,i)=>{
  const matches=t=>t.code==='axis-'+i
  const rows=now.filter(matches),current=rate(rows),previous=rate(prior.filter(matches))
  return {name,count:rows.length,current,previous,change:current===null||previous===null?null:current-previous}
 })
 const plans=goals.map(({name,axis,target})=>{
  if(!Number.isInteger(axis)||!dimensions[axis]||!Number.isFinite(target)||target<0||target>100)throw Error('goal')
  const d=dimensions[axis],gap=d.current===null?null:Math.max(0,target-d.current)
  const pending=now.find(t=>t.status!==2&&t.code==='axis-'+axis)
  return {name,target,gap,task:pending?.id,advice:gap===null?'先记录一次练习':gap===0?'保持当前节奏':'复盘'+d.name+'未完成的练习'}
 }).sort((a,b)=>(b.gap??-1)-(a.gap??-1))
 return {year,rate:rate(now),total:now.length,completed:now.filter(t=>t.status===2).length,dimensions,plans,
  summary:year+' 年截至 '+month+' 月，完成 '+view.growth.completed+' 项，获得 '+view.growth.awards+' EXP。'}
}
