// Read-only task advice. The existing task records and dependency rules remain authoritative.
import {dependency,type LinkedTask} from "./practical-logic"

export type AdvisorTask=LinkedTask & {title:string;cat:number}
export type AdviceReason="overdue"|"due"|"today"|"priority"|"action"|"review"
export type AdviceItem<T>={task:T;reason:AdviceReason}
export type Advice<T>={doNow:AdviceItem<T>[];waiting:T[];review:T[]}
export type Capacity="normal"|"low"
const datePattern=/^\d{4}-\d{2}-\d{2}$/
function day(value:string){
 if(!datePattern.test(value))return null
 const n=Date.parse(value+"T00:00:00Z")
 return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value?n:null
}
const active=(t:LinkedTask)=>t.section===0&&t.kind!==7&&!t.arch&&t.status!==2
const rank:Record<AdviceReason,number>={overdue:0,due:1,today:2,priority:3,review:4,action:5}

// Input candidates are the task hall's already-authorized live tasks; all provides
// prerequisite lookup, including completed/archived requirements. Never mutates either.
export function localAdvice<T extends AdvisorTask>(candidates:readonly T[],all:readonly T[],today:string,capacity:Capacity="normal"):Advice<T>{
 const now=day(today),index=new Map(all.map(t=>[t.id,t]))
 if(now===null)return {doNow:[],waiting:[],review:[]}
 const choices=new Map<string,AdviceItem<T>>(),waiting:T[]=[],review:T[]=[]
 const ids=new Set<string>()
 for(const t of candidates){
  if(!active(t)||ids.has(t.id))continue
  ids.add(t.id)
  const due=day(t.due),scheduled=day(t.date)
  if((t.due&&due===null)||(t.date&&scheduled===null)){review.push(t);continue}
  const dep=dependency(t,index)
  if(dep.state==="review"){review.push(t);continue}
  if(dep.state==="waiting"){waiting.push(t);continue}
  const deadline=due===null?Infinity:Math.round((due-now)/86400000)
  const future=scheduled!==null&&scheduled>now
  const mustCheck=deadline<=1
  const reason:AdviceReason|undefined=deadline<0?"overdue":mustCheck?"due":scheduled===now?"today":t.status===3&&!future?"review":t.priority&&!future?"priority":t.action>0&&!future?"action":undefined
  if((t.kind===5&&t.action===0&&!mustCheck)||!reason){waiting.push(t);continue}
  choices.set(t.id,{task:t,reason})
 }
 const distance=(t:T)=>{const d=day(t.due);return d===null?Infinity:d}
 const ordered=[...choices.values()].sort((a,b)=>rank[a.reason]-rank[b.reason]||distance(a.task)-distance(b.task)||Number(b.task.priority)-Number(a.task.priority)||a.task.id.localeCompare(b.task.id))
 // Low energy preserves urgent items instead of hiding more than two deadlines.
 const count=Math.max(capacity==="low"?2:4,ordered.filter(x=>rank[x.reason]<=1).length)
 return {doNow:ordered.slice(0,Math.min(ordered.length,count)),waiting,review}
}

export type CloudTask={slot:number;title:string;reason:AdviceReason;date:string;due:string;priority:boolean}
export type AdvisorInput={version:1;question:string;tasks:CloudTask[]}
export type AdvisorResult={summary:string;order:number[]}
const isObject=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x)
const exact=(o:Record<string,unknown>,keys:string[])=>Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))
export const ADVISOR_MAX_TASKS=8
export function cloudInput<T extends AdvisorTask>(items:readonly AdviceItem<T>[],question:string,displayTitle:(t:T)=>string,shareTitles:boolean):AdvisorInput{
 return {version:1,question:question.trim().slice(0,160),tasks:items.slice(0,ADVISOR_MAX_TASKS).map(({task,reason},i)=>({slot:i+1,title:shareTitles?displayTitle(task).slice(0,96):"",reason,date:day(task.date)!==null?task.date:"",due:day(task.due)!==null?task.due:"",priority:task.priority}))}
}
// Re-validate at the server boundary; unknown fields (including private notes,
// financial amounts, credentials, reward values, or real task IDs) are rejected.
export function parseAdvisorInput(x:unknown):AdvisorInput|null{
 if(!isObject(x)||!exact(x,["version","question","tasks"])||x.version!==1||typeof x.question!=="string"||!x.question.trim()||x.question.length>160||!Array.isArray(x.tasks)||x.tasks.length<1||x.tasks.length>ADVISOR_MAX_TASKS)return null
 const rows:CloudTask[]=[]
 for(const [i,t] of x.tasks.entries()){
  if(!isObject(t)||!exact(t,["slot","title","reason","date","due","priority"])||t.slot!==i+1||typeof t.title!=="string"||t.title.length>96||typeof t.reason!=="string"||!Object.hasOwn(rank,t.reason)||typeof t.date!=="string"||typeof t.due!=="string"||(t.date&&day(t.date)===null)||(t.due&&day(t.due)===null)||typeof t.priority!=="boolean")return null
  rows.push({slot:i+1,title:t.title,reason:t.reason as AdviceReason,date:t.date,due:t.due,priority:t.priority})
 }
 return {version:1,question:x.question,tasks:rows}
}
export function parseAdvisorResult(x:unknown,count:number):AdvisorResult|null{
 if(!isObject(x)||!exact(x,["summary","order"])||typeof x.summary!=="string"||!x.summary.trim()||x.summary.length>300||!Array.isArray(x.order)||x.order.length<1||x.order.length>count||x.order.some(n=>!Number.isInteger(n)||n<1||n>count)||new Set(x.order).size!==x.order.length)return null
 return {summary:x.summary,order:[...x.order]}
}
