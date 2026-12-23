// Local planning only: no persistence, guessed addresses/fees, or automatic rewards.
import {dependency,type LinkedTask} from "./practical-logic"
export type OutingTask=LinkedTask & {title:string;next:string}
export type OutingRow<T>={task:T;state:"ready"|"prerequisite"|"review"|"external-wait";timing:"overdue"|"today"|"future"|"unknown"}
const active=(t:LinkedTask)=>!!t.id&&t.section===0&&t.kind!==7&&!t.arch&&t.status!==2
export function validPlanDay(s:string){
 if(!/^\d{4}-\d\d-\d\d$/.test(s))return false
 const d=new Date(s+"T00:00:00Z");return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s
}
// Only explicitly identified waiting triggers / pending confirmations with no action
// are external waiting candidates. An action=2 is the owner's own reply, not waiting.
export const externalWait=(t:LinkedTask)=>t.action===0&&(t.kind===5||t.status===3)
export function outingRows<T extends OutingTask>(tasks:readonly T[],all:readonly T[],day:string):OutingRow<T>[]{
 if(!validPlanDay(day))return []
 const index=new Map(all.map(t=>[t.id,t])),ids=new Set<string>()
 const rows:OutingRow<T>[]=[]
 for(const task of tasks){
  if(!active(task)||ids.has(task.id))continue
  ids.add(task.id)
  const relation=dependency(task,index),badDate=[task.date,task.due].some(s=>s&&!validPlanDay(s))
  const state=badDate||relation.state==="review"?"review":relation.state==="waiting"?"prerequisite":externalWait(task)?"external-wait":task.action>0?"ready":"review"
  const timing=validPlanDay(task.due)&&task.due<day?"overdue":task.date===day||task.due===day?"today":validPlanDay(task.date)&&task.date>day||validPlanDay(task.due)&&task.due>day?"future":"unknown"
  rows.push({task,state,timing})
 }
 const rank={overdue:0,today:1,unknown:2,future:3}
 return rows.sort((a,b)=>rank[a.timing]-rank[b.timing]||Number(b.task.priority)-Number(a.task.priority)||(a.task.due||"9999").localeCompare(b.task.due||"9999")||a.task.id.localeCompare(b.task.id))
}
export const OUTING_FIELDS=["place","time","transport","materials","fee"] as const
export type OutingField=typeof OUTING_FIELDS[number]
export type OutingDetails=Partial<Record<OutingField,string>>
export function outingChecklist<T extends OutingTask>(rows:readonly OutingRow<T>[],ids:readonly string[],details:Readonly<Record<string,OutingDetails>>){
 const keys=new Set(ids),seen=new Set<string>()
 return rows.filter(r=>keys.has(r.task.id)&&!seen.has(r.task.id)&&seen.add(r.task.id)).map(r=>{
  const fields=Object.fromEntries(OUTING_FIELDS.map(k=>[k,details[r.task.id]?.[k]?.trim().slice(0,300)||null])) as Record<OutingField,string|null>
  return {...r,fields,unknown:OUTING_FIELDS.filter(k=>fields[k]===null),ready:r.state==="ready"}
 })
}
