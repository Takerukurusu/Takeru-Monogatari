import type { EventRow, Task } from "./data"

export type Localize = (cn:string, jp:string) => string

function valid(day:string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Date.parse(day))
    && new Date(day).toISOString().slice(0,10) === day
}
const shift = (day:string, n:number) => new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10)
const active = (t:Task) => !t.section && !t.arch && t.status !== 2 && t.kind !== 7

export function briefing(tasks:Task[], today:string, plan:string[]) {
  const priority = new Set(plan), counts=[0,0,0,0]
  const soon=shift(today,7), end=shift(today,30)
  const rows:{t:Task,day:string,due:string,bucket:number}[]=[]
  for(const t of tasks){
    if(!active(t))continue
    const due=valid(t.due)?t.due:"", date=valid(t.date)?t.date:""
    // A past plan with an upcoming deadline is still live. Show both dates when relevant.
    const day=date>=today&&(!due||date<due)?date:due||date
    const bucket=day&&day<today?0:day===today?1:priority.has(t.id)?2:
      day&&day<=soon?3:day&&day<=end?4:-1
    if(bucket<0)continue
    if(bucket<4)counts[bucket]++
    rows.push({t,bucket,day,due})
  }
  rows.sort((a,b)=>a.bucket-b.bucket||a.day.localeCompare(b.day)||
    Number(b.t.priority)-Number(a.t.priority)||a.t.id.localeCompare(b.t.id))
  return {rows,counts}
}

export function countdown(day:string,today:string,l:Localize){
  const n=(Date.parse(day)-Date.parse(today))/86400000
  if(!n)return l("今天","今日")
  return n<0?l("已过 "+(-n)+" 天",(-n)+"日経過"):l("还剩 "+n+" 天","あと"+n+"日")
}

export type Operation = "complete" | "delay" | "archive"
export function batchPlan(tasks:Task[], op:Operation, day:string, today:string): Task[] | null {
  if (!tasks.length || tasks.length > 60 || new Set(tasks.map(t=>t.id)).size !== tasks.length ||
      tasks.some(t=>!t.id || !active(t))) return null
  if (op === "complete") return tasks.map(t=>({...t,status:2,action:0,priority:false}))
  if (op === "archive") return tasks.map(t=>({...t,arch:true}))
  if (op !== "delay" || !valid(day) || day <= today ||
      tasks.some(t=>[t.due,t.date].some(d=>d && (!valid(d) || d >= day)))) return null
  // Move the deadline when present. Keep the original start, recurrence and settlement.
  return tasks.map(t=>t.due ? {...t,due:day} : {...t,date:day})
}

export function health(log:EventRow[], backup:string|null, today:string, stale:boolean, reset:boolean, pending:number) {
  const age = backup && valid(backup) && backup <= today ? (Date.parse(today)-Date.parse(backup))/86400000 : null
  const anomalies = log.filter(e=>!e.task?.id || !Number.isFinite(Date.parse(e.stamp)) ||
    (e.award != null && (!Number.isFinite(e.award) || e.award < 0)) ||
    (e.snap != null && (!Array.isArray(e.snap) || e.snap.some(s=>!s.task?.id || !Number.isFinite(Date.parse(s.stamp)))))).length
  const flags = {stale, unknown:age===null, old:age!==null && age>7, reset, malformed:anomalies>0, pending:pending>0}
  return {age, anomalies, flags, caution:Object.values(flags).some(Boolean)}
}

export function months(done:Task[], events:EventRow[], entries:Task[], year:number, tokyo:(n:number)=>string) {
  const rows=Array.from({length:12},(_,i)=>({month:i+1,done:0,exp:0,cost:0}))
  function row(d:string) {
    return valid(d) && d.startsWith(String(year)+"-") ? rows[Number(d.slice(5,7))-1] : undefined
  }
  for (const t of done) {
    const m=row(t.date)
    if (m) m.done++
  }
  for (const e of events) {
    if (!Number.isFinite(Date.parse(e.stamp))) continue
    const m=row(tokyo(Date.parse(e.stamp)))
    if (m && Number.isFinite(e.award) && (e.award ?? 0)>0) m.exp+=e.award ?? 0
  }
  for (const t of entries) {
    const m=row(t.date)
    if (m && !t.arch && t.section===7 && Number.isFinite(t.cost) && t.cost>0) m.cost+=t.cost
  }
  return rows
}

export function vehicle(entries:Task[], today:string) {
  const rows=entries.filter(t=>t.section===7 && !t.arch && valid(t.date) && t.date<=today)
  const start=shift(today,-89)
  const recent=rows.filter(t=>t.date>=start)
  const cost=recent.reduce((s,t)=>s+(Number.isFinite(t.cost)&&t.cost>0?t.cost:0),0)
  const kms=recent.map(t=>t.km).filter(k=>Number.isFinite(k)&&k>0)
  const distance=kms.length ? Math.max(...kms)-Math.min(...kms) : 0
  const fuel=rows.filter(t=>t.kind===2).sort((a,b)=>a.date.localeCompare(b.date)||a.km-b.km)
  let previous:Task|undefined, litres=0, lastKm=0
  const intervals:{date:string, rate:number}[]=[]
  for (const t of fuel) {
    if (!Number.isFinite(t.km) || t.km<=0 || !(t.litres>0) || !Number.isFinite(t.litres)) {
      previous=undefined
      litres=0
      continue
    }
    if (previous && t.km<=lastKm) { previous=undefined; litres=0 }
    lastKm=t.km
    if (previous) litres+=t.litres
    if (!t.full) continue
    if (previous && litres>0) intervals.push({date:t.date,rate:(t.km-previous.km)/litres})
    previous=t
    litres=0
  }
  return {cost, distance, perKm:distance>0?cost/distance:null, intervals:intervals.slice(-5)}
}
