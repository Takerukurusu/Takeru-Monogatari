import type {EventRow} from "./data"
import {parseBaseline,type BaselinePayload} from "./baseline-contract"
// Only the versioned JSON returned by the authenticated bootstrap is accepted.
// Do not import the server source or use a fixture fallback here.
export type Entry={baseline:BaselinePayload,log:EventRow[],publicFixture:boolean}
export type EntryResult={kind:"ready",entry:Entry}|{kind:"denied"}|{kind:"unavailable"}
export function parseEntry(value:unknown):Entry|null{
 if(!value||typeof value!=="object")return null
 const {baseline,log,publicFixture}=value as Entry
 const checked=parseBaseline(baseline)
 if(!checked||!Array.isArray(log)||log.some(e=>!e?.task?.id||typeof e.stamp!=="string"||!e.stamp)||typeof publicFixture!=="boolean")return null
 return {baseline:checked,log,publicFixture}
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
