import {blank,type Task,type EventRow,type Baseline} from "./data"
// Only the versioned JSON returned by the authenticated bootstrap is accepted.
// Do not import the server source or use a fixture fallback here.
export type Entry={baseline:Baseline&{version:1,date:string},log:EventRow[],publicFixture:boolean}
export type EntryResult={kind:"ready",entry:Entry}|{kind:"denied"}|{kind:"unavailable"}
function taskShape(t:unknown):t is Task{
 if(!t||typeof t!=="object"||!("id" in t)||typeof t.id!=="string"||!t.id)return false
 const record=t as Record<string,unknown>
 return Object.entries(blank).every(([k,v])=>typeof record[k]===typeof v&&(typeof record[k]!=="number"||Number.isFinite(record[k])))&&(record.prerequisiteId===undefined||typeof record.prerequisiteId==="string")
}
// Required structural profile records used by the HUD and its views. These
// are identifiers only, not default/private values. Dynamic quests stay optional.
const requiredAnchors={"r1-0":1,"r1-1":1,"r1-3":1,"r2-0":2,"r2-8":2,"r2-10":2,"r2-11":2,"r3-4":3,"r6-0":6,"r6-1":6}
export function parseEntry(value:unknown):Entry|null{
 if(!value||typeof value!=="object")return null
 const {baseline,log,publicFixture}=value as Entry
 if(!baseline||baseline.version!==1||typeof baseline.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(baseline.date)||!Number.isSafeInteger(baseline.xp)||baseline.xp<0||!Array.isArray(baseline.tasks)||!baseline.tasks.length||!baseline.tasks.every(taskShape)||new Set(baseline.tasks.map(t=>t.id)).size!==baseline.tasks.length||!Array.isArray(log)||log.some(e=>!e?.task?.id||typeof e.stamp!=="string"||!e.stamp)||typeof publicFixture!=="boolean")return null
 const sections=new Map(baseline.tasks.map(t=>[t.id,t.section]))
 if(Object.entries(requiredAnchors).some(([id,section])=>sections.get(id)!==section))return null
 const day=new Date(baseline.date+"T00:00:00Z")
 if(!Number.isFinite(day.getTime())||day.toISOString().slice(0,10)!==baseline.date)return null
 return {baseline,log,publicFixture}
}
export async function readEntry(request:typeof fetch,signal:AbortSignal):Promise<EntryResult>{
 try{
  const r=await request("/api?bootstrap=1",{cache:"no-store",signal})
  if(r.status===401||r.status===403)return {kind:"denied"}
  if(!r.ok)return {kind:"unavailable"}
  const entry=parseEntry(await r.json())
  return entry?{kind:"ready",entry}:{kind:"unavailable"}
 }catch{return {kind:"unavailable"}}
}
