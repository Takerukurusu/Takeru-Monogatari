// A daily read-only summary of authoritative local completions and current tasks.
// Annual review already defines completion identity; reuse it rather than awarding.
import {annualCompletions,effective,type Task,type EventRow,type Baseline} from "./data"
import {localAdvice,type Capacity} from "./motuan-advisor-logic"
import {externalWait,outingRows,validPlanDay} from "./outing-logic"
export function eveningSummary(log:EventRow[],baseline:Baseline,tasks:readonly Task[],all:readonly Task[],today:string,capacity:Capacity="normal"){
 if(!validPlanDay(today))return {completed:[],waiting:[],review:[],tomorrow:"",focus:[],urgent:[]}
 const history=effective(log).filter(e=>e.task?.id&&Number.isFinite(Date.parse(e.stamp))).map(e=>({task:e.task,stamp:e.stamp,award:e.award}))
 const current=new Map(all.map(t=>[t.id,t]))
 const completed=annualCompletions(history,today.slice(0,4),baseline).filter(t=>t.date===today&&t.kind!==7&&current.get(t.id)?.status===2)
 const rows=outingRows(tasks,all,today)
 const waiting=rows.filter(r=>r.state==="external-wait")
 const review=rows.filter(r=>r.state==="review"||r.state==="prerequisite")
 const tomorrow=new Date(Date.parse(today+"T00:00:00Z")+86400000).toISOString().slice(0,10)
 const advice=localAdvice(tasks.filter(t=>!externalWait(t)),all,tomorrow,capacity)
 const urgent=waiting.filter(r=>r.timing==="today"||r.timing==="overdue")
 // Only select original actionable records; a blocked item is never made actionable.
 const focus=advice.doNow.filter(r=>r.reason!=="review")
 return {completed,waiting,review,tomorrow,focus,urgent}
}
